"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import SiteNavigation from "./SiteNavigation";
import SidebarNavigation from "./SidebarNavigation";

type SiteFrameProps = {
  children: ReactNode;
};

const standaloneRoutes = ["/login", "/register", "/forgot-password"];

export default function SiteFrame({ children }: SiteFrameProps) {
  const pathname = usePathname();
  const isStandalone = standaloneRoutes.some((route) => pathname.startsWith(route));

  if (isStandalone) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteNavigation />
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[210px_minmax(0,1fr)] lg:px-8">
        <SidebarNavigation />
        <main className="min-w-0">{children}</main>
      </div>
    </>
  );
}
