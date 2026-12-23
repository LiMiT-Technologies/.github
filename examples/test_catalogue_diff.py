import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from catalogue_diff import catalogue, compare, main

TOOL = {"name": "lookup", "inputSchema": {"type": "object"}}
BASE = {"tools": [TOOL]}


class CatalogueTests(unittest.TestCase):
    def test_paginated(self):
        pages = [{"result": {**BASE, "nextCursor": "opaque"}},
                 {"result": {"tools": [dict(TOOL, name="second")]}}]
        self.assertEqual(list(catalogue(pages)), ["lookup", "second"])

    def test_bad_exports(self):
        bad = [[], {}, None, {"error": {}}, {"tools": None},
               dict(BASE, nextCursor="next"), [BASE, BASE],
               [dict(BASE, nextCursor="x"), {"tools": [], "nextCursor": "x"}, BASE],
               {"tools": [TOOL, TOOL]}, {"tools": [None]}, {"tools": [{}]},
               {"tools": [dict(TOOL, inputSchema={})]},
               {"tools": [dict(TOOL, outputSchema=None)]},
               {"tools": [dict(TOOL, annotations=False)]}]
        for i, sample in enumerate(bad):
            with self.subTest(case=i), self.assertRaises(ValueError):
                catalogue(sample)

    def test_review(self):
        for key, value in [("annotations", {"readOnlyHint": False}),
                           ("inputSchema", {"type": "object", "required": ["id"]}),
                           ("outputSchema", {"type": "object"}),
                           ("execution", {"taskSupport": "optional"})]:
            changed = catalogue({"tools": [dict(TOOL, **{key: value})]})
            self.assertEqual(compare(catalogue(BASE), changed)["changed"], {"lookup": [key]})

    def test_descriptions_and_order(self):
        alt = {"tools": [dict(TOOL, description="changed")]}
        self.assertEqual(catalogue(BASE), catalogue(alt))

    def test_cli(self):
        with tempfile.TemporaryDirectory() as tmp:
            a, b = [Path(tmp) / s for s in ("a", "b")]
            a.write_text(json.dumps(BASE))
            extra = json.dumps({"tools": [TOOL, dict(TOOL, name="extra")]})
            for raw, flags, code in [(extra, [], 0), (extra, ["--strict"], 1),
                                     (extra, ["--expected-count", "1"], 1),
                                     ('{"tools":[]}', [], 1),
                                     ('{"tools":[],"tools":[]}', [], 2),
                                     ('{"tools":[],"n":NaN}', [], 2), ("invalid", [], 2)]:
                b.write_text(raw)
                with self.subTest(raw=raw, flags=flags), contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                    self.assertEqual(main([str(a), str(b), *flags]), code)

    def test_large_catalogue(self):
        tools = [dict(TOOL, name=f"tool_{i}") for i in range(1253)]
        pages = [{"tools": tools[i:i+40], "nextCursor": str(i)}
                 for i in range(0, len(tools), 40)]
        del pages[-1]["nextCursor"]
        self.assertEqual(len(pages), 32)
        self.assertEqual(catalogue(pages), catalogue({"tools": tools[::-1]}))
