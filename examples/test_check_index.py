import unittest
from check_index import check

URL = "https://example.org/a.md"
ROW = {"id": "a", "markdown": URL}
INDEX = f"- [Știință]({URL}) Details\n"


class Coverage(unittest.TestCase):
    def test_unicode(self):
        self.assertEqual(check({"services": [ROW]}, INDEX), 1)

    def test_bad_catalogs(self):
        for rows in ([], None, [None], [{}], [ROW, ROW],
                     [ROW, dict(ROW, id="b")], [dict(ROW, markdown="http://example.org")]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                check({"services": rows}, INDEX)

    def test_exactly_once(self):
        for index in ("", URL, INDEX * 2, INDEX.replace(".md", ".mdx")):
            with self.subTest(index=index), self.assertRaises(ValueError):
                check({"services": [ROW]}, index)
