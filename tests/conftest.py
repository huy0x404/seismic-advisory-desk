"""Windows compatibility shim for gltest's Direct Mode loader.

The loader duplicates a temporary file onto stdin and then unlinks it. On
Windows the unlink fails while the descriptor is open. Defer those unlinks
until interpreter shutdown, when the descriptor has been released.
"""
import atexit
import os
import sys

if sys.platform == "win32":
    _original_unlink = os.unlink
    _deferred = []

    def _unlink(path):
        try:
            _original_unlink(path)
        except PermissionError:
            _deferred.append(path)

    os.unlink = _unlink

    @atexit.register
    def _cleanup_deferred():
        for path in _deferred:
            try:
                _original_unlink(path)
            except OSError:
                pass
