#!/usr/bin/env bash
# Replace the site URL used by SEO tags, robots.txt and sitemap.xml.
# Usage: ./scripts/set-domain.sh https://drawkid.example.com
set -euo pipefail

NEW="${1:-}"
if [[ -z "$NEW" ]]; then
  echo "Usage: $0 https://your-domain" >&2
  exit 1
fi
NEW="${NEW%/}"
OLD="https://drawkid.ameenulhaq.com"

cd "$(dirname "$0")/.."
for f in index.html robots.txt sitemap.xml; do
  sed -i.bak "s#${OLD}#${NEW}#g" "$f" && rm -f "$f.bak"
done
echo "Site URL set to ${NEW}/"
