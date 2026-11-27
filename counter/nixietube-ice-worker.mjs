const original = "https://count.getloli.com/@yuan-27-github-profile?theme=nixietube-1";
const githubImage = "https://camo.githubusercontent.com/735f262f06a2ccd5b53817d8ef477a810d58cf73aa8941efd2a992dad8911b6a/68747470733a2f2f636f756e742e6765746c6f6c692e636f6d2f407975616e2d32372d6769746875622d70726f66696c653f7468656d653d6e69786965747562652d31";
const filterId = "winter-profile-ice-blue";
const iceFilter = `<defs><filter id="${filterId}" color-interpolation-filters="sRGB">
  <feColorMatrix type="matrix" values=".35 0 .65 0 0  .57 .43 0 0 0  1 0 0 0 0  0 0 0 1 0"/>
</filter></defs>`;

export function recolor(svg) {
  const root = /<svg\b[^>]*>/i.exec(svg);
  const closing = svg.lastIndexOf("</svg>");
  if (!root || closing < root.index + root[0].length) {
    throw new Error("Moe Counter did not return a complete SVG.");
  }

  const bodyStart = root.index + root[0].length;
  return svg.slice(0, bodyStart) + iceFilter
    + `<g filter="url(#${filterId})">`
    + svg.slice(bodyStart, closing) + "</g>" + svg.slice(closing);
}

async function loadBadge() {
  for (const [name, url] of [["moe-counter", original], ["github-image", githubImage]]) {
    try {
      const upstream = await fetch(url, {
        headers: { Accept: "image/svg+xml" },
        signal: AbortSignal.timeout(5000),
      });
      if (!upstream.ok || !upstream.headers.get("content-type")?.includes("image/svg+xml")) {
        console.warn("Badge source rejected", name, upstream.status);
        continue;
      }
      return recolor(await upstream.text());
    } catch (error) {
      console.warn("Badge source unavailable", name, error.name);
    }
  }
  return null;
}

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path !== "/") return new Response("Not found.", { status: 404 });
    if (request.method !== "GET") {
      return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET" } });
    }

    const badge = await loadBadge();
    if (!badge) {
      return new Response("Counter temporarily unavailable.", {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return new Response(badge, {
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "no-store",
          "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
          "X-Content-Type-Options": "nosniff",
        },
    });
  },
};
