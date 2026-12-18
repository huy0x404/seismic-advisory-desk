# { "Depends": "py-genlayer:kzybg95x1gn21dw72m7hyg0maaap04n4nx55j9yt6fkdqxtz6bz0" }
"""Issue consensus-backed seismic advisory receipts from the official USGS feed."""
import json
import re
from datetime import datetime, timezone
import genlayer as gl
from genlayer import u256
from genlayer.storage import TreeMap

FEED = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"
EVENT_PAGE = "https://earthquake.usgs.gov/earthquakes/eventpage/"
EVENT_ID = r"[a-z0-9]{8,20}"
LIMIT = 900000
MAX_FEATURES = 5000
FINAL_STATUSES = ("reviewed", "manual")
# Deci-magnitude cutoffs. The last bound falls through to "major".
TIERS = ((30, "minimal"), (45, "light"), (60, "moderate"), (70, "strong"))
# Policy is compiled in so deployment takes no constructor arguments.
REVIEW_MAG10 = 45
MAX_DEPTH_KM = 700


def dump(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"))


def unique(pairs):
    out = {}
    for key, val in pairs:
        if key in out:
            raise ValueError("Duplicate key in official USGS record")
        out[key] = val
    return out


def bounded_number(value, low, high):
    if type(value) not in (int, float):
        raise ValueError("Missing or non-numeric USGS measurement")
    if value != value or value in (float("inf"), float("-inf")):
        raise ValueError("Non-finite USGS measurement")
    if not low <= value <= high:
        raise ValueError("USGS measurement outside supported range")
    return value


def iso_time(value):
    if type(value) is not int or not 946684800000 <= value <= 4102444800000:
        raise ValueError("Missing or implausible USGS timestamp")
    return datetime.fromtimestamp(value // 1000, timezone.utc).isoformat(
        timespec="milliseconds").replace("+00:00", "Z")


def check_id(value):
    if type(value) is not str or not re.fullmatch(EVENT_ID, value):
        raise ValueError("Use a USGS event ID such as us7000u6yx")
    return value


def classify(feature, review_mag10, max_depth):
    if type(feature) is not dict:
        raise ValueError("Malformed USGS feature")
    props, geometry = feature.get("properties"), feature.get("geometry")
    if type(props) is not dict or type(geometry) is not dict:
        raise ValueError("Malformed USGS feature body")
    coords = geometry.get("coordinates")
    if type(coords) is not list or len(coords) != 3:
        raise ValueError("Malformed USGS hypocenter")
    event = check_id(feature.get("id"))
    url = props.get("url")
    if type(url) is not str or url != EVENT_PAGE + event:
        raise ValueError("Event page does not match the USGS event ID")
    kind = props.get("type")
    if type(kind) is not str or not re.fullmatch(r"[a-z ]{3,30}", kind):
        raise ValueError("Malformed USGS event type")
    if kind != "earthquake":
        raise ValueError("Source event is not an earthquake")
    status = props.get("status")
    if status not in FINAL_STATUSES:
        raise ValueError("Only reviewed USGS events produce advisories")
    magnitude = bounded_number(props.get("mag"), -2.0, 10.0)
    mag_type = props.get("magType")
    if type(mag_type) is not str or not re.fullmatch(r"[a-zA-Z]{1,8}", mag_type):
        raise ValueError("Malformed USGS magnitude type")
    depth = bounded_number(coords[2], -100.0, max_depth)
    tsunami = props.get("tsunami")
    if type(tsunami) is not int or tsunami not in (0, 1):
        raise ValueError("Malformed USGS tsunami flag")
    occurred_ms, updated_ms = props.get("time"), props.get("updated")
    occurred_at, updated_at = iso_time(occurred_ms), iso_time(updated_ms)
    if updated_ms < occurred_ms:
        raise ValueError("USGS revision predates the origin time")
    place = props.get("place")
    if type(place) is not str or not 1 <= len(place) <= 160 or any(
            ord(char) < 32 for char in place):
        raise ValueError("Malformed USGS place label")

    mag10 = int(round(magnitude * 10))
    tier = "major"
    for bound, label in TIERS:
        if mag10 < bound:
            tier = label
            break
    reason = "advisory" if mag10 >= review_mag10 else "informational_below_threshold"
    return dump({
        "advisory_tier": tier, "depth_km": depth, "event_id": event,
        "event_type": kind, "magnitude": magnitude, "magnitude_type": mag_type,
        "occurred_at": occurred_at, "place": place, "reason": reason,
        "review_mag10": review_mag10, "reviewed_at": updated_at,
        "source": FEED, "status": status, "tsunami_review": tsunami == 1,
    })


def observe(event, review_mag10, max_depth):
    packet = gl.nondet.web.get(FEED)
    if packet.status != 200 or len(packet.body) > LIMIT:
        raise ValueError("Official USGS feed unavailable or oversized")
    document = json.loads(packet.body.decode("utf-8"), object_pairs_hook=unique)
    if document.get("type") != "FeatureCollection":
        raise ValueError("Official feed is not a GeoJSON feature collection")
    features = document.get("features")
    if type(features) is not list or len(features) > MAX_FEATURES:
        raise ValueError("Official feed listing is invalid or too large")
    matches = [row for row in features
               if type(row) is dict and row.get("id") == event]
    if len(matches) != 1:
        raise ValueError("Event missing or ambiguous in the official feed")
    return classify(matches[0], review_mag10, max_depth)


class SeismicAdvisoryDesk(gl.contract.Contract):
    review_mag10: u256
    maximum_depth_km: u256
    advisories: TreeMap[str, str]

    def __init__(self):
        self.review_mag10 = u256(REVIEW_MAG10)
        self.maximum_depth_km = u256(MAX_DEPTH_KM)

    @gl.public.view
    def policy(self) -> str:
        return dump({
            "maximum_depth_km": int(self.maximum_depth_km),
            "review_mag10": int(self.review_mag10),
            "source": FEED, "status_rule": "reviewed or manual",
        })

    @gl.public.view
    def advisory(self, event: str) -> str:
        return self.advisories.get(check_id(event), "")

    @gl.public.write
    def assess(self, event: str) -> str:
        event = check_id(event)
        cached = self.advisories.get(event, "")
        if cached:
            return cached
        threshold, depth = int(self.review_mag10), int(self.maximum_depth_km)

        def fetch():
            return observe(event, threshold, depth)

        def validate(proposed: gl.vm.Result) -> bool:
            if not isinstance(proposed, gl.vm.Return) or type(proposed.calldata) is not str:
                return False
            try:
                return fetch() == proposed.calldata
            except Exception:
                return False

        result = gl.vm.run_nondet(fetch, validate)
        self.advisories[event] = result
        return result
