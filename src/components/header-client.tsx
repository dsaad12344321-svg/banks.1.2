"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useState } from "react";
import { Download, Menu, X } from "lucide-react";

const navItems = [
  { name: "شهادات الادخار", href: "/" },
  { name: "الودائع", href: "/deposits" },
  { name: "أذون الخزانة", href: "/treasury-bills" },
  { name: "القروض", href: "/loans" },
];

export default function HeaderClient() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const closeMenu = () => setOpen(false);

  return (
    <header className="relative z-30 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Link
          href="/"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            src="/logo.png"
            alt="دليلك البنكي"
            width={40}
            height={40}
            priority
          />
          <span className="text-lg font-bold tracking-tight text-foreground">
            دليلك البنكي
          </span>
        </Link>

        <Link
          href="/Daleelak-Elbanky.apk"
          download
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="تحميل تطبيق دليلك البنكي"
          title="تحميل التطبيق"
        >
          <Download className="h-5 w-5" />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="mr-auto hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {open && (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          tabIndex={-1}
          onClick={closeMenu}
          className="fixed inset-0 z-40 cursor-default bg-black/40 md:hidden"
        />
      )}

      <aside
        id="mobile-navigation"
        aria-label="قائمة التنقل"
        aria-hidden={!open}
        className={clsx(
          "fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] border-l border-border bg-background shadow-xl transition-transform duration-200 ease-out md:hidden",
          open ? "translate-x-0" : "pointer-events-none translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <span className="font-bold text-foreground">القائمة</span>
          <button
            type="button"
            onClick={closeMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="إغلاق القائمة"
            tabIndex={open ? 0 : -1}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="التنقل على الهاتف" className="flex flex-col gap-1 p-4">
          {navItems.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                aria-current={active ? "page" : undefined}
                tabIndex={open ? 0 : -1}
                className={clsx(
                  "rounded-lg px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {item.name}
              </Link>
            );
          })}
          <Link
            href="/Daleelak-Elbanky.apk"
            download
            onClick={closeMenu}
            tabIndex={open ? 0 : -1}
            className="mt-2 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download className="h-4 w-4" />
            تحميل التطبيق
          </Link>
        </nav>
      </aside>
    </header>
  );
}
