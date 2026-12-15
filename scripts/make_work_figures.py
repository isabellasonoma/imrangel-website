#!/usr/bin/env python3
"""Draw the portfolio's work figures into the raw archive.

The schedule tooling runs on client data that cannot be published, so its
figures are drawn here instead: aggregate results that name no client, and one
synthetic network. Output lands in ``raw-images/Images`` beside the other raw
sources; ``npm run images`` then sizes them into ``src/assets/images``.

Usage::

    python scripts/make_work_figures.py
"""

from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "raw-images" / "Images"

# Site tokens (src/styles/tokens.css).
BRAND = "#016b01"
BRAND_SOFT = "#9cc79c"
INK = "#111111"
MUTED = "#6b6b6b"
BORDER = "#e2e2dd"
SUNKEN = "#f7f7f5"

plt.rcParams.update({
    "font.family": ["Georgia", "DejaVu Serif"],
    "font.size": 12,
    "axes.edgecolor": BORDER,
    "axes.labelcolor": MUTED,
    "xtick.color": MUTED,
    "ytick.color": INK,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "figure.facecolor": "white",
    "savefig.facecolor": "white",
})


def _title(ax, title: str, subtitle: str) -> None:
    ax.set_title(title, loc="left", fontsize=17, color=INK, pad=30)
    ax.text(0, 1.035, subtitle, transform=ax.transAxes, fontsize=11, color=MUTED)


def cpm_push() -> None:
    """A synthetic network: one reported slip, and how far it reaches."""
    acts = [  # name, duration (days), predecessors
        ("Design release", 10, []),
        ("Procure valves", 25, ["Design release"]),
        ("Fabricate spools", 18, ["Design release"]),
        ("Deliver to site", 6, ["Procure valves", "Fabricate spools"]),
        ("Install level 1", 14, ["Deliver to site"]),
        ("Install level 2", 14, ["Install level 1"]),
        ("Pressure test", 5, ["Install level 2"]),
        ("Insulate", 8, ["Pressure test"]),
        ("Turnover", 0, ["Insulate"]),
    ]
    slipped, slip = "Procure valves", 12

    def schedule(extra: dict[str, int]) -> dict[str, tuple[int, int]]:
        out: dict[str, tuple[int, int]] = {}
        for name, dur, preds in acts:
            start = max((out[p][1] for p in preds), default=0)
            out[name] = (start, start + dur + extra.get(name, 0))
        return out

    before, after = schedule({}), schedule({slipped: slip})
    fig, ax = plt.subplots(figsize=(11, 5.6), dpi=150)
    for i, (name, _, _) in enumerate(acts):
        y = len(acts) - 1 - i
        b0, b1 = before[name]
        a0, a1 = after[name]
        moved = a1 != b1
        if b1 == b0:  # milestone
            ax.scatter([b1], [y + 0.18], marker="D", s=55, color=BORDER, zorder=3)
            ax.scatter([a1], [y - 0.18], marker="D", s=70,
                       color=BRAND if moved else MUTED, zorder=3)
        else:
            ax.barh(y + 0.18, b1 - b0, left=b0, height=0.3, color=BORDER)
            color = "#c0582b" if name == slipped else (BRAND if moved else BRAND_SOFT)
            ax.barh(y - 0.18, a1 - a0, left=a0, height=0.3, color=color)
        if moved:
            ax.text(a1 + 1.2, y - 0.18, f"+{a1 - b1}d", va="center",
                    fontsize=10, color="#c0582b" if name == slipped else BRAND)
    ax.set_yticks(range(len(acts)), [a[0] for a in reversed(acts)])
    ax.tick_params(axis="y", length=0)
    ax.set_xlabel("Working days")
    ax.set_xlim(0, max(v[1] for v in after.values()) + 10)
    ax.grid(axis="x", color=SUNKEN)
    ax.set_axisbelow(True)
    _title(ax, "One reported date, every downstream date",
           "Grey: plan.  Orange: the date the PM reported.  Green: what moved because of it.  "
           "Synthetic network.")
    fig.tight_layout()
    fig.savefig(OUT / "work-cpm-push.png")
    plt.close(fig)


def transmission() -> None:
    rows = [
        ("Within one company", 0.76),
        ("Across companies", 0.51),
        ("Finish-to-start links", 0.60),
        ("Finish-to-finish links", 0.20),
        ("All links", 0.53),
        ("Placebo test", 0.00),
    ]
    fig, ax = plt.subplots(figsize=(11, 4.8), dpi=150)
    ys = list(range(len(rows)))[::-1]
    for y, (label, v) in zip(ys, rows):
        color = BRAND if label == "All links" else (MUTED if "Placebo" in label else BRAND_SOFT)
        ax.barh(y, v, height=0.6, color=color)
        label_text = f"{v:.2f}  (SE 0.03)" if label == "All links" else f"{v:.2f}"
        ax.text(v + 0.012, y, label_text, va="center", fontsize=11, color=INK)
    ax.set_yticks(ys, [r[0] for r in rows])
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(0, 1)
    ax.set_xlabel("Share of a predecessor's slip that reaches its successor")
    ax.grid(axis="x", color=SUNKEN)
    ax.set_axisbelow(True)
    _title(ax, "How much delay passes down a logic link",
           "Fixed-effects regression over 189,913 link observations, six update cycles")
    fig.tight_layout()
    fig.savefig(OUT / "work-delay-transmission.png")
    plt.close(fig)


def gate_watch() -> None:
    rows = [("Gate Watch model", 10.7), ("“Nothing moves”", 11.6),
            ("“Same as last cycle”", 15.1)]
    fig, ax = plt.subplots(figsize=(11, 3.6), dpi=150)
    ys = [2, 1, 0]
    for y, (label, v) in zip(ys, rows):
        ax.barh(y, v, height=0.55, color=BRAND if y == 2 else BORDER)
        ax.text(v + 0.2, y, f"{v:.1f} days", va="center", fontsize=11, color=INK)
    ax.set_yticks(ys, [r[0] for r in rows])
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(0, 18)
    ax.set_xlabel("Mean absolute error on contract gates, next cycle (lower is better)")
    ax.grid(axis="x", color=SUNKEN)
    ax.set_axisbelow(True)
    _title(ax, "Forecasting next cycle's gate movement",
           "Trained on earlier cycles, scored on the one that followed")
    fig.tight_layout()
    fig.savefig(OUT / "work-gate-watch.png")
    plt.close(fig)


def site_ranks() -> None:
    """echobuild F-010: per-resident hiring moves real sites up and cities down."""
    rows = [  # place, rank before, rank after (None = unranked)
        ("Phoenix, AZ", 1, 122),
        ("New York, NY", 5, 352),
        ("Childress, TX", 21, 15),
        ("Conesville, OH (pop. 329)", None, 11),
    ]
    fig, ax = plt.subplots(figsize=(11, 5.4), dpi=150)
    unranked = 420
    for place, b, a in rows:
        up = a < (b or unranked)
        color = BRAND if up else MUTED
        b_ = b or unranked
        ax.plot([0, 1], [b_, a], color=color, lw=2.2, marker="o", ms=7)
        ax.text(-0.04, b_, f"{place}  #{b}" if b else f"{place}  unranked",
                ha="right", va="center", fontsize=11, color=color)
        ax.text(1.04, a, f"#{a}", ha="left", va="center", fontsize=11, color=color)
    ax.set_yscale("log")
    ax.invert_yaxis()
    ax.set_xlim(-0.9, 1.25)
    ax.set_ylim(600, 0.7)
    ax.axis("off")
    ax.text(0, 0.62, "Ranked by raw job count", ha="center", fontsize=11, color=MUTED)
    ax.text(1, 0.62, "Ranked by field roles per resident", ha="center", fontsize=11,
            color=MUTED)
    ax.set_ylim(600, 0.55)
    fig.suptitle("Scoring hiring per resident: sites rise, head offices fall",
                 x=0.02, ha="left", fontsize=17, color=INK)
    fig.tight_layout()
    fig.savefig(OUT / "work-echobuild-ranks.png")
    plt.close(fig)


def gold_set() -> None:
    rows = [("Hybrid: rules + local LLM", 96), ("Rule-only tagger", 20),
            ("Recruiting platform's parser", 2)]
    fig, ax = plt.subplots(figsize=(11, 3.4), dpi=150)
    ys = [2, 1, 0]
    for y, (label, v) in zip(ys, rows):
        ax.barh(y, v, height=0.55, color=BRAND if y == 2 else BORDER)
        ax.text(v + 1, y, f"{v}%", va="center", fontsize=11, color=INK)
    ax.set_yticks(ys, [r[0] for r in rows])
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(0, 108)
    ax.set_xlabel("Jobs recovered from the résumé, against a hand-labelled gold set")
    ax.grid(axis="x", color=SUNKEN)
    ax.set_axisbelow(True)
    _title(ax, "Reading résumés: three systems, one answer key",
           "125 positions and 131 projects labelled by hand")
    fig.tight_layout()
    fig.savefig(OUT / "work-finprint-gold.png")
    plt.close(fig)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for draw in (cpm_push, transmission, gate_watch, site_ranks, gold_set):
        draw()
        print(f"drew {draw.__name__}")


if __name__ == "__main__":
    main()
