import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Sparkles, UserCheck } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";

interface ReplacementReq {
  id: string;
  worksite_name?: string;
  client_name?: string;
  absent_employee_name?: string;
  required_skill: string;
  needed_date: string;
  reason: string;
  status: string;
}

interface Candidate {
  employee_id: string;
  employee_code: string;
  full_name: string;
  designation: string;
  skill_category: string;
  experience_years: number;
  status: string;
  match_score: number;
  reasons: string[];
  shift_conflict: boolean;
}

export function ReplacementsPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["replacement-requests"],
    queryFn: () => apiRequest<ReplacementReq[]>("/replacements/requests"),
  });

  const { data: recommendations = [], isFetching: loadingRecs } = useQuery({
    queryKey: ["replacement-recs", activeRequestId],
    queryFn: () => apiRequest<Candidate[]>(`/replacements/requests/${activeRequestId}/recommendations`),
    enabled: !!activeRequestId,
  });

  const approveMut = useMutation({
    mutationFn: ({ requestId, employeeId }: { requestId: string; employeeId: string }) =>
      apiRequest(`/replacements/requests/${requestId}/approve`, {
        method: "POST",
        body: JSON.stringify({ replacement_employee_id: employeeId, additional_cost: 0 }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["replacement-requests"] });
      setActiveRequestId(null);
      pushToast({ title: "Replacement worker assigned & shift updated", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Operations", "Smart Replacement Engine"]}
        title="Replacement & Shortage Management"
        description="Intelligent candidate ranking by skill match, availability, KYC verification, and zero shift conflicts"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-3">
          {isLoading ? (
            <Card className="p-6 h-32 animate-pulse" />
          ) : requests.length === 0 ? (
            <Card className="p-8 text-center text-[13px] text-[#64748B]">No replacement requests open.</Card>
          ) : (
            requests.map((r) => (
              <Card
                key={r.id}
                className={`p-4 cursor-pointer transition-colors ${
                  activeRequestId === r.id ? "border-[#2563EB] bg-[#EFF6FF]/40" : "hover:border-[#CBD5E1]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[14px] font-semibold text-[#172B4D]">
                      {r.client_name} · {r.worksite_name}
                    </p>
                    <p className="text-[12px] text-[#64748B] mt-0.5">
                      Required Skill: <strong className="text-[#172B4D]">{r.required_skill}</strong> · Date: {r.needed_date}
                    </p>
                    <p className="text-[12px] text-[#64748B] mt-1">{r.reason}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                {r.status === "open" && (
                  <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex justify-end">
                    <Button
                      size="sm"
                      variant={activeRequestId === r.id ? "primary" : "secondary"}
                      icon={<Sparkles className="h-3.5 w-3.5" />}
                      onClick={() => setActiveRequestId(r.id)}
                    >
                      Find Ranked Replacements
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>

        <div className="lg:col-span-6">
          <Card className="p-5">
            <h3 className="text-[15px] font-semibold text-[#172B4D] mb-1">Recommended Replacement Candidates</h3>
            <p className="text-[12px] text-[#64748B] mb-4">
              Select an open shortage request to rank conflict-free candidates
            </p>

            {!activeRequestId ? (
              <div className="py-12 text-center text-[13px] text-[#94A3B8]">
                Click "Find Ranked Replacements" on any open request.
              </div>
            ) : loadingRecs ? (
              <div className="py-8 text-center text-[13px] text-[#64748B]">Scoring candidates...</div>
            ) : recommendations.length === 0 ? (
              <div className="py-8 text-center text-[13px] text-[#64748B]">
                No conflict-free candidates available for this date.
              </div>
            ) : (
              <div className="space-y-3">
                {recommendations.map((c) => (
                  <div key={c.employee_id} className="p-3.5 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#172B4D]">
                          {c.full_name} <span className="text-xs font-mono text-[#64748B]">({c.employee_code})</span>
                        </p>
                        <p className="text-[12px] text-[#64748B]">
                          {c.designation} · {c.skill_category} · {c.experience_years} yrs exp
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-semibold">
                        {c.match_score}% Match
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.reasons.map((rs) => (
                        <span key={rs} className="inline-flex items-center gap-1 text-[11px] bg-white border border-[#E2E8F0] px-2 py-0.5 rounded-full text-[#172B4D]">
                          <CheckCircle2 className="h-3 w-3 text-[#16A34A]" /> {rs}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex justify-end">
                      <Button
                        size="sm"
                        icon={<UserCheck className="h-3.5 w-3.5" />}
                        loading={approveMut.isPending}
                        onClick={() => approveMut.mutate({ requestId: activeRequestId, employeeId: c.employee_id })}
                      >
                        Approve & Assign
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
