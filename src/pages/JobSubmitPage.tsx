import { Outlet, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SUBMIT_TABS = [
  { value: "slurm", to: "/jobs/submit", labelKey: "jobSubmitTabs.slurm" },
  { value: "fpga", to: "/jobs/submit/fpga", labelKey: "jobSubmitTabs.fpga" },
] as const;

export default function JobSubmitPage() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const current = pathname.startsWith("/jobs/submit/fpga") ? "fpga" : "slurm";

  return (
    <div className="w-full max-w-5xl px-6 py-10 space-y-4">
      <Tabs
        value={current}
        onValueChange={(value) => {
          const tab = SUBMIT_TABS.find((tab) => tab.value === value);
          if (tab) navigate(tab.to);
        }}
      >
        <TabsList>
          {SUBMIT_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="px-3">
              {t(tab.labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Outlet />
    </div>
  );
}
