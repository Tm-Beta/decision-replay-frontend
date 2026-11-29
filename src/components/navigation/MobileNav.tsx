"use client";

import { Bell, LayoutGrid, Folder, MessageCircle, UserRound, LogOut, HelpCircle, Settings } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuthStore } from "@/store/useAuthStore";
import { getDueReviews, invalidateDueReviews } from "@/lib/dueReviewsCache";

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, openTourModal, logout } = useAuthStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const [dueCount, setDueCount] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) { setDueCount(0); return; }
    let active = true;
    const uid = user.id;
    const loadDue = (force = false) => {
      getDueReviews(uid, force)
        .then((rows) => { if (active) setDueCount(rows.length); })
        .catch(() => {});
    };
    const handleChanged = () => {
      invalidateDueReviews();
      loadDue(true);
    };
    const handleFocus = () => loadDue(false);
    loadDue(false);
    window.addEventListener("reviews-changed", handleChanged);
    window.addEventListener("focus", handleFocus);
    return () => {
      active = false;
      window.removeEventListener("reviews-changed", handleChanged);
      window.removeEventListener("focus", handleFocus);
    };
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (!profileOpen) return;
    function dismissOnOutside(event: PointerEvent) {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setProfileOpen(false);
      profileButton.current?.focus();
    }
    document.addEventListener("pointerdown", dismissOnOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOnOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [profileOpen]);

  if (!isAuthenticated) return null;

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    router.push("/");
  };

  const links = [
    { href: "/", label: "Home", icon: LayoutGrid, active: pathname === "/" },
    { href: "/decisions", label: "Collections", icon: Folder, active: pathname.startsWith("/decisions") },
    { href: "/dna", label: "Chat", icon: MessageCircle, active: pathname.startsWith("/dna") },
    { href: "/notifications", label: "Alerts", icon: Bell, active: pathname === "/notifications" },
  ];
  const profileActive = profileOpen || pathname === "/settings";
  const initials = (user?.name || "User").trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join("").toUpperCase();

  return (
    <div className="app-mobile-dock md:hidden">
      <nav aria-label="Mobile navigation" className="app-mobile-nav">
        {links.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setProfileOpen(false)}
            aria-current={active ? "page" : undefined}
            aria-label={label === "Alerts" && dueCount > 0 ? `Alerts (${dueCount} due)` : undefined}
            className="app-mobile-nav-item"
            data-active={active}
          >
            <span className="app-mobile-nav-icon">
              <Icon size={19} aria-hidden="true" />
              {label === "Alerts" && dueCount > 0 && <span className="app-mobile-alert-dot" />}
            </span>
            <span>{label}</span>
          </Link>
        ))}

        <div className="min-w-0" ref={profileRef}>
          <button
            type="button"
            ref={profileButton}
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            aria-controls={profileOpen ? "mobile-profile-panel" : undefined}
            className="app-mobile-nav-item"
            data-active={profileActive}
          >
            <span className="app-mobile-nav-icon"><UserRound size={19} aria-hidden="true" /></span>
            <span>Profile</span>
          </button>

          {/* Mobile Profile Dropdown Popup (Opens upwards above bottom nav) */}
          <AnimatePresence>
            {profileOpen && (
              <motion.div
                id="mobile-profile-panel"
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.15 }}
                className="absolute bottom-full right-0 mb-2 w-64 max-w-full rounded-2xl border border-border/80 bg-card p-2 shadow-dock z-50 text-foreground backdrop-blur-2xl"
              >
                {/* User Info Header with Avatar */}
                <div className="p-2.5 border-b border-border/60 mb-1 flex items-center gap-2.5">
                  <div className="relative h-9 w-9 rounded-full overflow-hidden bg-plum-100 dark:bg-plum-900/60 text-primary font-bold text-xs grid place-items-center ring-1 ring-border/80 shrink-0">
                    <span>{initials || "U"}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-display text-xs font-bold text-foreground truncate">
                      {user?.name || "User"}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate font-mono">
                      {user?.email || ""}
                    </div>

                  </div>
                </div>

                {/* Menu Options */}
                <div className="space-y-0.5">
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="w-full min-h-11 flex items-center gap-2 px-2.5 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-left"
                  >
                    <Settings className="h-3.5 w-3.5 text-spring-400" />
                    <span>Settings & Character</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      openTourModal();
                    }}
                    className="w-full min-h-11 flex items-center gap-2 px-2.5 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-left"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-primary" />
                    <span>Take Product Tour</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full min-h-11 flex items-center gap-2 px-2.5 py-2 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors text-left"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </div>
  );
}
