const original = "https://count.getloli.com/@yuan-27-github-profile?theme=nixietube-1";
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

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path !== "/") return new Response("Not found.", { status: 404 });
    if (request.method !== "GET") {
      return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET" } });
    }

    try {
      const upstream = await fetch(original, {
        headers: { Accept: "image/svg+xml" },
        signal: AbortSignal.timeout(5000),
      });
      if (!upstream.ok || !upstream.headers.get("content-type")?.includes("image/svg+xml")) {
        throw new Error("Moe Counter returned an invalid response.");
      }
      return new Response(recolor(await upstream.text()), {
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "no-store",
          "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      return new Response("Counter temporarily unavailable.", { status: 502 });
    }
  },
};
