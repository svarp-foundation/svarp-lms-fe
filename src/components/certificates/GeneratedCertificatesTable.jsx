import React, { useState, useMemo } from "react";
import {
  DataTable,
  SearchBar,
  FilterTabs,
  StatusBadge,
  Button,
  Modal,
  FormTextarea,
} from "../common";
import { downloadCertificatePdf } from "../../utils/certificate";
import { Download, Ban, RefreshCw } from "lucide-react";

export const GeneratedCertificatesTable = ({
  certificates = [],
  loading = false,
  error = null,
  onRefresh,
  onRevoke,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [downloadingId, setDownloadingId] = useState(null);

  // Revocation modal state
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [revoking, setRevoking] = useState(false);

  const counts = useMemo(() => {
    const active = certificates.filter((c) => c.status !== "revoked").length;
    const revoked = certificates.filter((c) => c.status === "revoked").length;
    return { all: certificates.length, active, revoked };
  }, [certificates]);

  const filteredCertificates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return certificates.filter((cert) => {
      if (statusFilter === "active" && cert.status === "revoked") return false;
      if (statusFilter === "revoked" && cert.status !== "revoked") return false;

      if (!q) return true;
      return (
        cert.certificate_code?.toLowerCase().includes(q) ||
        cert.student_name?.toLowerCase().includes(q) ||
        cert.student_email?.toLowerCase().includes(q) ||
        cert.course_title?.toLowerCase().includes(q)
      );
    });
  }, [certificates, searchTerm, statusFilter]);

  const handleDownload = async (cert) => {
    setDownloadingId(cert.id);
    try {
      const pdfUrl = cert.pdf_url || `/media/${cert.certificate_code}.pdf`;
      await downloadCertificatePdf(pdfUrl, cert.certificate_code);
    } catch (err) {
      console.error("Failed to download certificate:", err);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenRevoke = (cert) => {
    setRevokeTarget(cert);
    setRevokeReason("");
  };

  const handleConfirmRevoke = async (e) => {
    e.preventDefault();
    if (!revokeTarget || !revokeReason.trim()) return;
    setRevoking(true);
    try {
      await onRevoke(revokeTarget.id, revokeReason.trim());
      setRevokeTarget(null);
      setRevokeReason("");
    } finally {
      setRevoking(false);
    }
  };

  const statusTabs = [
    { id: "all", label: "All", count: counts.all },
    { id: "active", label: "Active", count: counts.active },
    { id: "revoked", label: "Revoked", count: counts.revoked },
  ];

  const columns = [
    {
      key: "certificate_code",
      label: "Certificate Code",
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-[#1f3b45]">
          {row.certificate_code}
        </span>
      ),
    },
    {
      key: "student",
      label: "Learner",
      render: (row) => (
        <div className="min-w-0">
          <div className="font-semibold text-slate-900 truncate">
            {row.student_name}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {row.student_email}
          </div>
        </div>
      ),
    },
    {
      key: "course_title",
      label: "Course",
      render: (row) => (
        <span className="font-medium text-slate-700 line-clamp-1">
          {row.course_title}
        </span>
      ),
    },
    {
      key: "issued_at",
      label: "Issued Date",
      render: (row) => (
        <span className="text-slate-500 whitespace-nowrap">
          {row.issued_at
            ? new Date(row.issued_at).toLocaleDateString("en-IN", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
            : "—"}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <div className="space-y-0.5">
          <StatusBadge status={row.status || "active"} />
          {row.status === "revoked" && row.revoked_reason && (
            <p
              className="text-[11px] text-rose-600 max-w-[180px] truncate"
              title={row.revoked_reason}
            >
              {row.revoked_reason}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            icon={Download}
            loading={downloadingId === row.id}
            onClick={() => handleDownload(row)}
          >
            PDF
          </Button>
          {row.status !== "revoked" && onRevoke && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              icon={Ban}
              onClick={() => handleOpenRevoke(row)}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              Revoke
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <FilterTabs
          tabs={statusTabs}
          activeTab={statusFilter}
          onChange={setStatusFilter}
        />

        <div className="flex items-center gap-2">
          <SearchBar
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student, email, course, or code..."
            className="w-full sm:w-80"
          />
          {onRefresh && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={onRefresh}
              loading={loading}
            >
              Refresh
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={filteredCertificates}
        loading={loading}
        emptyTitle="No certificates found"
        emptyDescription={
          searchTerm || statusFilter !== "all"
            ? "No generated certificates match your current search or filter."
            : "No certificates have been issued to learners yet."
        }
      />

      <Modal
        isOpen={!!revokeTarget}
        onClose={revoking ? () => {} : () => setRevokeTarget(null)}
        title="Revoke Certificate"
        subtitle={
          revokeTarget
            ? `${revokeTarget.certificate_code} • ${revokeTarget.student_name}`
            : ""
        }
        size="sm"
        showClose={!revoking}
      >
        <form onSubmit={handleConfirmRevoke} className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Revoking this certificate marks it as invalid during public QR verification and hides it from the learner's earned certificates list.
          </p>

          <FormTextarea
            label="Reason for Revocation"
            name="revoke_reason"
            required
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
            placeholder="Enter the reason for revoking this certificate..."
            rows={3}
          />

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={revoking}
              onClick={() => setRevokeTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={revoking}
              disabled={!revokeReason.trim()}
            >
              Revoke Certificate
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default GeneratedCertificatesTable;

