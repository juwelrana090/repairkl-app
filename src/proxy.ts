import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { ROLE_DEFAULT_PATHS } from "@/lib/auth/roles";

function resolveJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set in production");
  }
  return new TextEncoder().encode(
    secret ?? "repairkl-dev-secret-change-me",
  );
}

const SECRET = resolveJwtSecret();

// Paths that require a login. Everything else — marketing pages, blog,
// /sitemap.xml, /robots.txt, auth pages — is public and crawlable, so new
// public routes (and SEO files) can never be walled off by accident again.
// Keep in sync with the route groups under src/app/ and robots.ts.
const PROTECTED_PREFIXES = [
  "/admin",
  "/worker",
  "/support",
  "/builder-preview",
  // Auth-walled customer app (see robots.ts):
  "/home",
  "/booking",
  "/checkout",
  "/orders",
  "/profile",
  "/review",
  "/saved",
  "/search",
  "/notifications",
  "/services",
];

// Roles that may enter /admin/. Page-level permissions are checked in the layout and API routes.
const ADMIN_PANEL_ROLES = ["ADMIN", "SUPER_ADMIN", "EDITOR"];

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Handle force-logout flag (set by API error handlers on 401)
  if (searchParams.get("logout") === "1") {
    const cleanUrl = new URL(request.url);
    cleanUrl.searchParams.delete("logout");
    const response = NextResponse.redirect(cleanUrl);
    response.cookies.delete("repairkl_token");
    return response;
  }

  const token = request.cookies.get("repairkl_token")?.value;

  // Skip auth check for API routes and static files
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) {
    return NextResponse.next();
  }

  const protectedPath = isProtectedPath(pathname);

  // No token → redirect to login (only on protected paths; public pages,
  // sitemap.xml and robots.txt stay open to visitors and crawlers)
  if (!token && protectedPath) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Has token on /login or /register → redirect to the role dashboard.
  // "/" is intentionally NOT redirected: logged-in users can view the public
  // site and reach their panel via the nav user menu (A3/A4).
  if (token && (pathname === "/login" || pathname === "/register")) {
    try {
      const { payload } = await jwtVerify(token, SECRET);
      const role = (payload as { role: string }).role;
      const defaultPath = ROLE_DEFAULT_PATHS[role] ?? "/home";
      return NextResponse.redirect(new URL(defaultPath, request.url));
    } catch {
      // Invalid token — clear it and allow login page
      const response = NextResponse.next();
      response.cookies.delete("repairkl_token");
      return response;
    }
  }

  // Protected path with token — verify role access
  if (token && protectedPath) {
    try {
      const { payload } = await jwtVerify(token, SECRET);
      const role = (payload as { role: string }).role;

      // Block CUSTOMER from admin/worker/support panels
      if (role === "CUSTOMER") {
        const adminPaths = ["/admin/", "/worker/", "/support/"];
        if (adminPaths.some((p) => pathname.startsWith(p))) {
          return NextResponse.redirect(new URL("/home", request.url));
        }
      }

      // Block roles outside the admin panel from /admin/ paths
      if (!ADMIN_PANEL_ROLES.includes(role) && pathname.startsWith("/admin/")) {
        return NextResponse.redirect(
          new URL(ROLE_DEFAULT_PATHS[role] ?? "/home", request.url),
        );
      }

      // Block non-WORKER from /worker/ paths
      if (role !== "WORKER" && pathname.startsWith("/worker/")) {
        return NextResponse.redirect(
          new URL(ROLE_DEFAULT_PATHS[role] ?? "/home", request.url),
        );
      }

      // Block non-SUPPORT from /support/ paths
      if (
        role !== "SUPPORT" &&
        role !== "ADMIN" &&
        role !== "SUPER_ADMIN" &&
        pathname.startsWith("/support/")
      ) {
        return NextResponse.redirect(
          new URL(ROLE_DEFAULT_PATHS[role] ?? "/home", request.url),
        );
      }
    } catch {
      // Invalid/expired token — clear and redirect to login
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete("repairkl_token");
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/|assets/|images/|icons/|fonts/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
