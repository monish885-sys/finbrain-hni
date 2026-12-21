"use client";

import { useEffect, useMemo, useState } from "react";
import { dayPlan as demoDayPlan } from "@capstone/demo-data";
import type { DayPlan, DayPlanItem, DayPlanItemStatus } from "@capstone/types";
import { PLATFORM_DISCLAIMER } from "@capstone/types";
import { PortalShell } from "@/components/portal-shell";
import { PortalScopeBanner, usePortalRoute } from "@/components/portal-route";
import {
  PageHeader,
  GlassCard,
  PremiumBadge,
  GradientStatCard,
} from "@/components/premium";
import { Button } from "@capstone/ui";
import { ClipboardCheck, CheckCircle2, XCircle } from "lucide-react";

const STORAGE_KEY = "capstone_day_plan";

function loadPlan(): DayPlan {
  if (typeof window === "undefined") return demoDayPlan as DayPlan;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DayPlan;
  } catch {
    /* use fixture */
  }
  return structuredClone(demoDayPlan as DayPlan);
}

function persist(plan: DayPlan) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
}

function nextStatus(items: DayPlanItem[]): DayPlan["status"] {
  if (items.some((i) => i.status === "proposed")) return "awaiting_ca";
  if (items.some((i) => i.status === "ca_approved" || i.status === "ca_edited")) return "awaiting_hni";
  if (items.some((i) => i.status === "hni_approved")) return "partially_cleared";
  return "closed";
}

function statusLabel(status: DayPlanItemStatus): string {
  const labels: Record<DayPlanItemStatus, string> = {
    proposed: "Awaiting CA",
    ca_approved: "CA approved",
    ca_edited: "CA edited",
    ca_rejected: "CA rejected",
    hni_approved: "HNI approved",
    hni_dismissed: "HNI dismissed",
  };
  return labels[status];
}

export default function DeskPage() {
  const portalId = usePortalRoute("desk");
  const isCa = portalId === "ca";
  const [plan, setPlan] = useState<DayPlan>(demoDayPlan as DayPlan);

  useEffect(() => {
    setPlan(loadPlan());
  }, []);

  const pendingCa = plan.items.filter((i) => i.status === "proposed").length;
  const pendingHni = plan.items.filter((i) => i.status === "ca_approved" || i.status === "ca_edited").length;
  const cleared = plan.items.filter((i) => i.status === "hni_approved").length;

  const roleHint = useMemo(() => {
    if (isCa) return "CA workspace — review Fin proposals. Nothing executes from this desk.";
    return "HNI approval — only CA-cleared items become Action Cards you may act on outside CAPSTONE.";
  }, [isCa]);

  const apply = (id: string, status: DayPlanItemStatus) => {
    const items = plan.items.map((item) => (item.id === id ? { ...item, status } : item));
    const next: DayPlan = {
      ...plan,
      items,
      status: nextStatus(items),
      updated_at: new Date().toISOString(),
    };
    setPlan(next);
    persist(next);
  };

  const reset = () => {
    const fresh = structuredClone(demoDayPlan as DayPlan);
    setPlan(fresh);
    persist(fresh);
  };

  return (
    <PortalShell>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Fin operating desk"
          title="Day Plan"
          description={roleHint}
          icon={<ClipboardCheck className="h-7 w-7 text-gold" />}
          badge={<PremiumBadge variant="gold">CA → HNI</PremiumBadge>}
        />

        <PortalScopeBanner />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <GradientStatCard variant="primary" label="Plan status" value={plan.status.replaceAll("_", " ")} sublabel={plan.as_of_date} />
          <GradientStatCard variant="gold" label={isCa ? "Awaiting CA" : "Awaiting HNI"} value={isCa ? pendingCa : pendingHni} sublabel="Review only" />
          <GradientStatCard variant="dark" label="Cleared cards" value={cleared} sublabel="Instructions, not execution" />
        </div>

        <GlassCard>
          <p className="text-sm text-muted-foreground leading-relaxed">{plan.summary}</p>
          <p className="mt-3 text-xs text-muted-foreground">{PLATFORM_DISCLAIMER}</p>
        </GlassCard>

        <div className="space-y-4">
          {plan.items.map((item) => {
            const canCa = isCa && item.status === "proposed";
            const canHni = !isCa && (item.status === "ca_approved" || item.status === "ca_edited");
            return (
              <GlassCard key={item.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-gold">{item.category.replaceAll("_", " ")}</p>
                    <h2 className="font-display text-xl mt-1">{item.title}</h2>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{item.details}</p>
                    <p className="text-xs text-muted-foreground mt-2">{item.rationale}</p>
                    {item.required_citations.length > 0 && (
                      <p className="text-xs text-gold mt-2">{item.required_citations.join(" · ")}</p>
                    )}
                  </div>
                  <PremiumBadge variant={item.status === "hni_approved" ? "success" : "info"}>
                    {statusLabel(item.status)}
                  </PremiumBadge>
                </div>
                {(canCa || canHni) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {canCa && (
                      <>
                        <Button type="button" onClick={() => apply(item.id, "ca_approved")}>
                          <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> CA approve</span>
                        </Button>
                        <Button type="button" variant="secondary" onClick={() => apply(item.id, "ca_rejected")}>
                          <span className="inline-flex items-center gap-2"><XCircle className="h-4 w-4" /> Reject</span>
                        </Button>
                      </>
                    )}
                    {canHni && (
                      <>
                        <Button type="button" onClick={() => apply(item.id, "hni_approved")}>
                          Approve as Action Card
                        </Button>
                        <Button type="button" variant="secondary" onClick={() => apply(item.id, "hni_dismissed")}>
                          Dismiss
                        </Button>
                      </>
                    )}
                  </div>
                )}
                {item.status === "hni_approved" && (
                  <p className="mt-3 text-sm text-emerald-300">
                    Action Card ready. Execute outside CAPSTONE with your broker, bank, or CA.
                  </p>
                )}
              </GlassCard>
            );
          })}
        </div>

        <Button type="button" variant="secondary" onClick={reset}>
          Reset demo Day Plan
        </Button>
      </div>
    </PortalShell>
  );
}
