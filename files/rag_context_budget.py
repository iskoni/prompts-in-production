#!/usr/bin/env python3
"""Compute available retrieval budget for a RAG context pack."""

from __future__ import annotations

import argparse


def tokens(text: str) -> int:
    count = int(text)
    if count < 0:
        raise argparse.ArgumentTypeError("a token count cannot be negative")
    return count


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--context-limit", type=tokens, required=True)
    parser.add_argument("--reserved-output", type=tokens, default=0)
    parser.add_argument("--system", type=tokens, default=0)
    parser.add_argument("--user", type=tokens, default=0)
    parser.add_argument("--tools", type=tokens, default=0)
    parser.add_argument("--buffer", type=tokens, default=0)
    args = parser.parse_args()

    used = args.reserved_output + args.system + args.user + args.tools + args.buffer
    available = args.context_limit - used
    print(f"context_limit={args.context_limit}")
    print(f"reserved_total={used}")
    print(f"available_retrieval_tokens={available}")
    if available < 0:
        print("status=over_budget")
        return 2
    print("status=ok")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
