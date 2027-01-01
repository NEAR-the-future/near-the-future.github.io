#!/usr/bin/env python3
"""Fetch Google Scholar profile citations and update Jekyll data."""

from __future__ import annotations

import argparse
import datetime as dt
import html
import pathlib
import re
import sys
import urllib.error
import urllib.request


PROFILE_URL = "https://scholar.google.com/citations?user=PDP31hEAAAAJ&hl=en"
OUTPUT = pathlib.Path("_data/scholar.yml")


def fetch_profile() -> str:
    request = urllib.request.Request(
        PROFILE_URL,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0 Safari/537.36"
            )
        },
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", errors="replace")


def extract_citations(page: str) -> int:
    page = html.unescape(page)

    # The first metric is the all-time total. The label may be wrapped in a link.
    table_match = re.search(
        r'>\s*Citations\s*(?:</a>\s*)?</td>\s*<td[^>]*class=["\x27]gsc_rsb_std["\x27][^>]*>\s*([\d,]+)\s*</td>',
        page,
        re.IGNORECASE,
    )
    if table_match:
        return int(table_match.group(1).replace(",", ""))

    meta_match = re.search(r'<meta\b[^>]*\bCited by\s+([0-9,]+)', page, re.IGNORECASE)
    if meta_match:
        return int(meta_match.group(1).replace(",", ""))

    raise ValueError("Could not find Google Scholar citation count in profile HTML.")


def today() -> str:
    site_timezone = dt.timezone(dt.timedelta(hours=8))
    return dt.datetime.now(site_timezone).date().isoformat()


def write_data(citations: int) -> None:
    checked_at = today()
    OUTPUT.write_text(
        "\n".join(
            [
                f'profile_url: "{PROFILE_URL}"',
                f"citations: {citations}",
                f'checked_at: "{checked_at}"',
                "",
            ]
        ),
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--if-needed", action="store_true", help="Skip a successful check on the same Beijing date.")
    args = parser.parse_args()
    if args.if_needed and OUTPUT.exists() and f'checked_at: "{today()}"' in OUTPUT.read_text().splitlines():
        print("Google Scholar was already checked today.")
        return 0
    try:
        citations = extract_citations(fetch_profile())
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        print(f"Failed to update Google Scholar citations: {exc}", file=sys.stderr)
        return 1

    write_data(citations)
    print(f"Updated Google Scholar citations: {citations}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
