"""Measure how reliably the pipeline returns a valid schema.

Run from the backend folder:  python -m eval.run_eval
Writes eval/results.md (git-ignored; copy the numbers into the README).
"""
import json
import time
from pathlib import Path

from app.llm import generate_form

HERE = Path(__file__).parent


def main() -> None:
    prompts = json.loads((HERE / "prompts.json").read_text())
    first_try = after_retry = failed = 0
    latencies: list[float] = []
    rows = []

    for p in prompts:
        start = time.time()
        try:
            _, attempts = generate_form(p)
            status = "valid (1st try)" if attempts == 1 else f"valid (attempt {attempts})"
            if attempts == 1:
                first_try += 1
            else:
                after_retry += 1
        except Exception as e:
            status = f"FAILED: {str(e)[:60]}"
            failed += 1
        dt = time.time() - start
        latencies.append(dt)
        rows.append(f"| {p[:60]} | {status} | {dt:.1f}s |")
        print(rows[-1])

    n = len(prompts)
    summary = (
        f"\n## Results ({n} prompts)\n"
        f"- Valid on first try: {first_try}/{n} ({100 * first_try / n:.0f}%)\n"
        f"- Valid after retry: {first_try + after_retry}/{n} ({100 * (first_try + after_retry) / n:.0f}%)\n"
        f"- Failed: {failed}/{n}\n"
        f"- Avg latency: {sum(latencies) / n:.1f}s\n"
    )
    print(summary)
    table = "| Prompt | Result | Time |\n|---|---|---|\n" + "\n".join(rows)
    (HERE / "results.md").write_text(summary + "\n" + table + "\n")


if __name__ == "__main__":
    main()
