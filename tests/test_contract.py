from pathlib import Path
import json
import os
import pytest
from gltest.direct import VMContext, create_address, deploy_contract

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "contracts/seismic_advisory_desk.py"
FEED = r"^https://earthquake\.usgs\.gov/earthquakes/feed/v1\.0/summary/all_day\.geojson$"
EVENT = "us7000u6yx"
LOW = "aka2026yyyrak"


def feature(**override):
    event = override.pop("event", EVENT)
    props = dict(
        mag=5.9, place="76 km SSW of Ende, Indonesia", time=1797577608168,
        updated=1797587548140, magType="mww", status="reviewed", tsunami=0,
        type="earthquake",
        url="https://earthquake.usgs.gov/earthquakes/eventpage/" + event,
    )
    props.update(override.pop("props", {}))
    props.update(override)
    return {
        "type": "Feature",
        "id": event,
        "properties": props,
        "geometry": {"type": "Point", "coordinates": [105.1, -8.4, 104.467]},
    }


def document(*rows):
    return json.dumps({"type": "FeatureCollection", "features": list(rows)})


@pytest.fixture
def env():
    vm = VMContext()
    vm.check_pickling = True
    with vm.activate(), vm.prank(create_address("desk-user")):
        yield vm, deploy_contract(SRC, vm)


def feed(vm, *rows, status=200, body=None):
    vm.clear_mocks()
    vm.mock_web(FEED, {"status": status, "body": body or document(*rows)})


def test_policy_view(env):
    _, contract = env
    policy = json.loads(contract.policy())
    assert policy["review_mag10"] == 45
    assert policy["maximum_depth_km"] == 700
    assert policy["source"].endswith("/all_day.geojson")


def test_advisory_boundary_and_immutable_receipt(env):
    vm, contract = env
    feed(vm, feature(mag=4.5))
    first = contract.assess(EVENT)
    result = json.loads(first)
    assert result["reason"] == "advisory"
    assert result["advisory_tier"] == "moderate"
    assert result["review_mag10"] == 45
    feed(vm, feature(mag=4.6), status=503)
    assert first == contract.assess(EVENT) == contract.advisory(EVENT)


def test_below_threshold_is_recorded_as_informational(env):
    vm, contract = env
    feed(vm, feature(mag=4.4, place="142 km NE of Chalkyitsik, Alaska"))
    result = json.loads(contract.assess(EVENT))
    assert result["reason"] == "informational_below_threshold"
    assert result["advisory_tier"] == "light"
    assert json.loads(contract.advisory(EVENT)) == result


@pytest.mark.parametrize("magnitude,tier,reason", [
    (2.9, "minimal", "informational_below_threshold"),
    (3.0, "light", "informational_below_threshold"),
    (4.4, "light", "informational_below_threshold"),
    (4.5, "moderate", "advisory"),
    (5.9, "moderate", "advisory"),
    (6.0, "strong", "advisory"),
    (7.1, "major", "advisory"),
])
def test_advisory_tier_mapping(env, magnitude, tier, reason):
    vm, contract = env
    feed(vm, feature(mag=magnitude))
    result = json.loads(contract.assess(EVENT))
    assert result["advisory_tier"] == tier
    assert result["reason"] == reason


def test_tsunami_flag_is_preserved(env):
    vm, contract = env
    feed(vm, feature(mag=6.2, tsunami=1))
    assert json.loads(contract.assess(EVENT))["tsunami_review"] is True


@pytest.mark.parametrize("change", [
    dict(status="automatic"),
    dict(status="deleted"),
    dict(type="quarry blast"),
    dict(mag=None),
    dict(mag="5.9"),
    dict(magType=None),
    dict(tsunami=2),
    dict(url="https://earthquake.usgs.gov/earthquakes/eventpage/other0000"),
    dict(updated=1797577608167),
    dict(place=""),
])
def test_invalid_evidence_does_not_write(env, change):
    vm, contract = env
    feed(vm, feature(**change))
    with pytest.raises(Exception):
        contract.assess(EVENT)
    assert contract.advisory(EVENT) == ""


def test_malformed_identifiers_are_rejected(env):
    vm, contract = env
    feed(vm, feature(event="US7000U6YX"))
    with pytest.raises(Exception):
        contract.assess("US7000U6YX")
    with pytest.raises(Exception):
        contract.advisory("short")
    assert contract.advisory(EVENT) == ""


def test_missing_ambiguous_or_duplicate_evidence_does_not_write(env):
    vm, contract = env
    feed(vm, feature(event=LOW))
    with pytest.raises(Exception):
        contract.assess(EVENT)
    feed(vm, feature(), feature())
    with pytest.raises(Exception):
        contract.assess(EVENT)
    feed(vm, feature(), body=document(feature()).replace('"mag": 5.9', '"mag": 5.9, "mag": 4.4'))
    with pytest.raises(Exception):
        contract.assess(EVENT)
    assert contract.advisory(EVENT) == ""


def test_feed_error_is_not_a_negative_decision(env):
    vm, contract = env
    feed(vm, feature(), status=503)
    with pytest.raises(Exception):
        contract.assess(EVENT)
    assert contract.advisory(EVENT) == ""


def test_live_feed_replay(env):
    path = os.environ.get("SEISMIC_LIVE_FEED")
    if not path:
        pytest.skip("set SEISMIC_LIVE_FEED to a captured official USGS feed")
    vm, contract = env
    vm.clear_mocks()
    vm.mock_web(FEED, {"status": 200, "body": Path(path).read_text(encoding="utf-8")})
    high = json.loads(contract.assess(EVENT))
    low = json.loads(contract.assess(LOW))
    assert high["reason"] == "advisory"
    assert high["advisory_tier"] == "moderate"
    assert high["magnitude"] == 5.9
    assert high["depth_km"] == 104.467
    assert high["occurred_at"] == "2026-12-18T07:06:48.000Z"
    assert low["reason"] == "informational_below_threshold"
    assert low["advisory_tier"] == "light"
    assert low["magnitude"] == 4.1


def test_validator_rejects_invented_tier_and_changed_evidence(env):
    vm, contract = env
    feed(vm, feature(mag=5.9))
    result = json.loads(contract.assess(EVENT))
    assert vm.run_validator() is True
    result["advisory_tier"] = "major"
    assert vm.run_validator(leader_result=json.dumps(result, sort_keys=True, separators=(",", ":"))) is False
    feed(vm, feature(mag=4.4))
    assert vm.run_validator() is False


def test_validator_ignores_display_text_but_not_measurements(env):
    vm, contract = env
    feed(vm, feature())
    contract.assess(EVENT)
    feed(vm, feature(title="Changed headline", felt=7))
    assert vm.run_validator() is True
    feed(vm, feature(mag=5.8))
    assert vm.run_validator() is False
