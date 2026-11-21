#!/usr/bin/env python3
"""Regenerate the portfolio's static gallery cards from assets/data/projects.json."""

import json
import re
from html import escape
from pathlib import Path
from textwrap import indent
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.html"
CATALOG = ROOT / "assets/data/projects.json"
IMAGES = ROOT / "assets/images"


def render_url(render):
    path = (IMAGES / render["file"]).resolve()
    if not path.is_relative_to(IMAGES) or not path.is_file():
        raise ValueError(f"Missing or invalid image: {render['file']}")
    return f"assets/images/{quote(path.relative_to(IMAGES).as_posix())}"


def render_card(project, section, index):
    title = escape(project["title"])
    project_type = escape(project["type"])
    renders = project["renders"]
    if not renders:
        raise ValueError(f"{project['title']} needs at least one render.")

    files = [render_url(render) for render in renders]
    captions = [escape(render["caption"]) for render in renders]
    cover, *extras = renders
    cover_alt = escape(cover.get("alt", cover["caption"]))
    size = "".join(f' {key}="{int(cover[key])}"' for key in ("width", "height") if key in cover)
    cover_style = project.get("coverStyle")
    art = f' data-art="{escape(cover_style)}"' if cover_style else ""
    multiple = bool(extras)
    render_count = f"{len(renders)} renders" if multiple else "1 render"

    html = [
        f'<article class="work-card" id="work-{section}-{index + 1}" data-gallery data-project-type="{project_type}">',
        f'  <a class="work-project" href="{files[0]}" data-gallery-image data-caption="{captions[0]}"'
        f' aria-label="View {title}, {render_count}">',
        f'    <div class="work-media"{art}>',
        f'      <img src="{files[0]}"{size} alt="{cover_alt}" loading="lazy" decoding="async">',
        "    </div>",
        f'    <span class="work-project-name">{title}</span>',
        "  </a>",
    ]
    if multiple:
        html.extend(['  <details class="gallery-sources">', "    <summary>More renders</summary>", "    <ul>"])
        for render, path, caption in zip(extras, files[1:], captions[1:]):
            alt = f' data-alt="{escape(render["alt"])}"' if "alt" in render else ""
            html.append(f'      <li><a href="{path}" data-gallery-image data-caption="{caption}"{alt}>{caption}</a></li>')
        html.extend(["    </ul>", "  </details>"])
    html.append("</article>")
    return "\n".join(html)


def render_categories(projects, section):
    categories = {}
    if section == "environments":
        categories["Stadiums"] = [
            '<a class="work-project" href="#featured" data-work-arena>\n'
            '  <div class="work-media"><img src="assets/images/grand-arena.webp" width="1440" height="1000" '
            'alt="" loading="lazy" decoding="async"></div>\n'
            '  <span class="work-project-name">The Grand Arena</span>\n'
            '</a>'
        ]
    default = "Other builds" if section == "environments" else "Other models"
    for index, project in enumerate(projects):
        category = project.get("category", "").strip() or default
        categories.setdefault(category, []).append(render_card(project, section, index))

    groups = []
    for number, (category, cards) in enumerate(categories.items(), start=1):
        heading_id = f"work-{section}-category-{number}"
        markup = [
            f'<div class="work-category" role="group" aria-labelledby="{heading_id}">',
            f'  <h4 class="work-category-label" id="{heading_id}">{escape(category)}</h4>',
            '  <div class="work-category-items">',
            indent("\n".join(cards), "    "),
            "  </div>",
            "</div>",
        ]
        groups.append("\n".join(markup))
    return "\n".join(groups)


def render_index(html):
    projects = json.loads(CATALOG.read_text(encoding="utf-8"))
    for section in ("environments", "models"):
        start = f"<!-- projects:{section} -->"
        end = f"<!-- /projects:{section} -->"
        block = re.compile(rf"(?m)^([ \t]*){start}\n[\s\S]*?^[ \t]*{end}$")
        cards = render_categories(projects[section], section)

        def replace(match):
            padding = match[1]
            card_lines = "\n" + indent(cards, padding) if cards else ""
            return f"{padding}{start}{card_lines}\n{padding}{end}"

        html, count = block.subn(replace, html)
        if count != 1:
            raise ValueError(f"Expected a single gallery marker pair in index.html for {section}.")
    return html


def update_index():
    original = INDEX.read_text(encoding="utf-8")
    updated = render_index(original)
    if updated != original:
        INDEX.write_text(updated, encoding="utf-8")
    return updated


if __name__ == "__main__":
    update_index()
    print("Updated the environment and model galleries in index.html.")
