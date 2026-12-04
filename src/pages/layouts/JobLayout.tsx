import { Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import SideBar, { type NavItem } from "@/components/Sidebar";
import ErrorBoundary from "@/components/ErrorBoundary";

export default function JobLayout() {
  const { t } = useTranslation();

  const jobNavItems: NavItem[] = [
    {
      to: `/jobs`,
      label: t("jobsSideBar.ListNavLink"),
    },
    {
      to: `/jobs/submit`,
      label: t("jobsSideBar.SubmitNavLink"),
      // Stay active on the sub-tabs, e.g. /jobs/submit/fpga.
      end: false,
    },
    {
      to: `/jobs/environment-module`,
      label: t("jobsSideBar.EnvModuleNavLink"),
    },
  ];

  return (
    <div className="flex w-full">
      <div className="min-w-xs border-r">
        <SideBar
          title={t("jobsSideBar.title")}
          navItems={jobNavItems}
          className="min-w-36"
        />
      </div>
      <main className="flex-1 flex justify-center">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
