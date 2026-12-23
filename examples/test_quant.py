import datetime as dt
import unittest
from quant import summarize, UTC


class PublicFeedTests(unittest.TestCase):
    def test_public_boundary(self):
        now = dt.datetime(2026, 1, 2, 1, tzinfo=UTC)
        row = dict(status="LOCKED", pair="BTC/USD", action="secret")
        data = dict(as_of="2026-01-02T00:00:00Z", tickets=[row, row])
        result = summarize(data, now)
        self.assertEqual(result["pairs"], ["BTC/USD"])
        self.assertEqual(result["ticket_count"], 2)
        self.assertNotIn("secret", str(result))
        for change in (dict(as_of="2026-01-01T23:59:59Z"), dict(as_of="2026-01-02T02:00:00Z"),
                       dict(as_of="2026-01-02T00:00:00"), dict(tickets=[]),
                       dict(tickets=[dict(row, status="OPEN")]),
                       dict(tickets=[dict(row, pair="untrusted content")]), dict(tickets=[None])):
            with self.subTest(change=change), self.assertRaises(ValueError):
                summarize(data | change, now)
