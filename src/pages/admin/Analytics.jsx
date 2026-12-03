import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api from "../../lib/api";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, FilterTabs, StatCard, Button } from "../../components/common";
import {
  AnalyticsTrendChart,
  StudentRegistrationChart,
  CoursePerformanceTable,
  InstructorPerformanceTable,
  EngagementBreakdown,
  LearnerPerformanceTable,
  CourseLearnersModal,
  LearnerCoursesModal,
} from "../../components/analytics";
import {
  RefreshCw,
  BarChart3,
  BookOpen,
  Users,
  GraduationCap,
  IndianRupee,
  Award,
  ClipboardCheck,
  Clock,
  ArrowRight,
  UserCheck,
  UserX,
} from "lucide-react";

const VALID_TABS = new Set(["overview", "revenue", "courses", "learners"]);
const RANGE_OPTIONS = [
  { id: "all", label: "All Time" },
  { id: "12m", label: "12 Months" },
  { id: "6m", label: "6 Months" },
  { id: "30d", label: "30 Days" },
];

export const Analytics = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") || "overview";
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "overview";
  const rawRange = searchParams.get("range") || "all";
  const activeRange = RANGE_OPTIONS.some((r) => r.id === rawRange) ? rawRange : "all";

  const courseIdParam = searchParams.get("courseId");
  const learnerIdParam = searchParams.get("learnerId");
  const selectedCourseId = courseIdParam ? Number(courseIdParam) : null;
  const selectedLearnerId = learnerIdParam || null;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [coursesSubTab, setCoursesSubTab] = useState("courses"); // "courses" | "instructors"
  const [drillBack, setDrillBack] = useState(null); // { type: "course" | "learner", id, label }

  const updateParams = useCallback(
    (updates) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(updates).forEach(([k, v]) => {
          if (v === null || v === undefined || v === "") {
            next.delete(k);
          } else {
            next.set(k, String(v));
          }
        });
        return next;
      });
    },
    [setSearchParams]
  );

  const fetchAnalytics = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      try {
        const res = await api.get("/admin/analytics", {
          params: {
            range: activeRange,
            ...(forceRefresh ? { refresh: true } : {}),
          },
        });
        setData(res.data);
      } catch (err) {
        console.error("Failed to load platform analytics", err);
      } finally {
        setLoading(false);
      }
    },
    [activeRange]
  );

  useEffect(() => {
    fetchAnalytics(false);
  }, [fetchAnalytics]);

  const summary = data?.summary || {};
  const learnerGrowth = data?.learner_growth || {};
  const rangeLabel = RANGE_OPTIONS.find((r) => r.id === activeRange)?.label || "All Time";

  const navTabs = [
    {
      id: "overview",
      label: "Platform Overview",
      icon: BarChart3,
    },
    {
      id: "revenue",
      label: "Revenue & Sales",
      icon: IndianRupee,
    },
    {
      id: "courses",
      label: "Courses & Assessments",
      icon: BookOpen,
      count: data?.course_analytics?.length,
    },
    {
      id: "learners",
      label: "Learners & Growth",
      icon: GraduationCap,
      count: data?.learners_analytics?.length,
    },
  ];

  const openCourseModal = (courseId) => {
    setDrillBack(null);
    updateParams({ courseId, learnerId: null });
  };

  const openLearnerModal = (userId) => {
    setDrillBack(null);
    updateParams({ learnerId: userId, courseId: null });
  };

  const closeModals = () => {
    setDrillBack(null);
    updateParams({ courseId: null, learnerId: null });
  };

  const avgOrderValue =
    (summary.total_paid_orders || 0) > 0
      ? Math.round((summary.total_revenue || 0) / summary.total_paid_orders)
      : 0;

  const certifiedLearnersCount = (data?.learners_analytics || []).filter(
    (l) => (l.certificates_count || 0) > 0
  ).length;

  return (
    <AdminLayout
      headerActions={
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateParams({ range: opt.id })}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  activeRange === opt.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={() => fetchAnalytics(true)}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <PageHeader
            title="Platform Analytics"
            subtitle="Clear breakdown of platform performance, revenue streams, course assessments, and learner progress"
          />

          {/* Mobile Timeframe Selector */}
          <div className="flex sm:hidden items-center gap-1 bg-slate-100 p-1 rounded-lg self-start">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateParams({ range: opt.id })}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  activeRange === opt.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean 4-Tab Navigation */}
        <div className="border-b border-slate-200">
          <FilterTabs
            tabs={navTabs}
            activeTab={activeTab}
            onChange={(tab) => updateParams({ tab })}
          />
        </div>

        {/* TAB 1: PLATFORM OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label={`Revenue (${rangeLabel})`}
                value={`₹${(summary.total_revenue || 0).toLocaleString("en-IN")}`}
                sub={`${summary.total_paid_orders || 0} paid orders`}
                icon={IndianRupee}
                to={`/admin/analytics?tab=revenue&range=${activeRange}`}
                valueColor="text-emerald-700"
              />
              <StatCard
                label={`Enrollments (${rangeLabel})`}
                value={(summary.total_enrollments || 0).toLocaleString()}
                sub={`${summary.total_learners || 0} total learners`}
                icon={GraduationCap}
                to={`/admin/analytics?tab=learners&range=${activeRange}`}
              />
              <StatCard
                label="Completion Rate"
                value={`${summary.completion_rate || 0}%`}
                sub={`${summary.total_certificates || 0} certificates issued`}
                icon={Award}
                to={`/admin/analytics?tab=courses&range=${activeRange}`}
              />
              <StatCard
                label="Pending Reviews"
                value={(summary.pending_reviews_count || 0).toLocaleString()}
                sub={`${summary.total_submissions || 0} total submissions`}
                icon={Clock}
                to="/admin/submissions"
                valueColor={(summary.pending_reviews_count || 0) > 0 ? "text-amber-600" : "text-slate-900"}
              />
            </div>

            <AnalyticsTrendChart
              trends={data?.monthly_trends}
              loading={loading}
              metrics={["revenue", "enrollments", "certificates", "new_learners"]}
              defaultMetric="revenue"
              title="Platform Activity Trends"
              subtitle="Track revenue, enrollments, certificates, and signups over time"
              rangeLabel={rangeLabel}
            />

            <EngagementBreakdown
              summary={summary}
              engagement={data?.engagement}
              loading={loading}
              section="highlights"
              onSelectCourse={openCourseModal}
              onSelectLearner={openLearnerModal}
            />
          </div>
        )}

        {/* TAB 2: REVENUE & SALES */}
        {activeTab === "revenue" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label={`Total Revenue (${rangeLabel})`}
                value={`₹${(summary.total_revenue || 0).toLocaleString("en-IN")}`}
                sub={`${summary.total_paid_orders || 0} total paid orders`}
                icon={IndianRupee}
                valueColor="text-emerald-700"
              />
              <StatCard
                label="Course Enrollment Sales"
                value={`₹${(summary.course_revenue || 0).toLocaleString("en-IN")}`}
                sub={`${summary.course_paid_orders || 0} course purchases`}
                icon={BookOpen}
              />
              <StatCard
                label="Paid Certificate Fees"
                value={`₹${(summary.certificate_revenue || 0).toLocaleString("en-IN")}`}
                sub={`${summary.certificate_paid_orders || 0} certificate unlocks`}
                icon={Award}
                valueColor="text-amber-700"
              />
              <StatCard
                label="Avg Order Value"
                value={`₹${avgOrderValue.toLocaleString("en-IN")}`}
                sub="Across all completed orders"
                icon={BarChart3}
              />
            </div>

            <AnalyticsTrendChart
              trends={data?.monthly_trends}
              loading={loading}
              metrics={["revenue", "course_revenue", "certificate_revenue"]}
              defaultMetric="revenue"
              title="Revenue Breakdown Over Time"
              subtitle="Compare total revenue against course sales and paid certificate unlocks"
              rangeLabel={rangeLabel}
            />

            <EngagementBreakdown
              summary={summary}
              engagement={data?.engagement}
              loading={loading}
              section="revenue"
              onSelectCourse={openCourseModal}
            />

            <div className="flex items-center justify-end">
              <Link
                to="/admin/payments"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
              >
                <span>View individual payment transactions</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}

        {/* TAB 3: COURSES & ASSESSMENTS */}
        {activeTab === "courses" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Total Courses"
                value={summary.total_courses || 0}
                sub={`${summary.published_courses || 0} published • ${summary.draft_courses || 0} drafts`}
                icon={BookOpen}
                to="/admin/courses"
              />
              <StatCard
                label={`Submissions (${rangeLabel})`}
                value={(summary.total_submissions || 0).toLocaleString()}
                sub={`${summary.pending_reviews_count || 0} awaiting review`}
                icon={ClipboardCheck}
                to="/admin/submissions"
              />
              <StatCard
                label="Avg Quiz Accuracy"
                value={`${summary.avg_mcq_score_pct || 0}%`}
                sub="Auto-graded MCQs"
                icon={Award}
              />
              <StatCard
                label="Avg Assignment Grade"
                value={`${summary.avg_subjective_grade || 0}%`}
                sub="Instructor-evaluated tasks"
                icon={Users}
              />
            </div>

            <EngagementBreakdown
              summary={summary}
              engagement={data?.engagement}
              loading={loading}
              section="composition"
            />

            {/* Courses vs Instructors Sub-view */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setCoursesSubTab("courses")}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      coursesSubTab === "courses"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Course Breakdown ({data?.course_analytics?.length || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoursesSubTab("instructors")}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      coursesSubTab === "instructors"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Instructor Breakdown ({data?.instructor_analytics?.length || 0})
                  </button>
                </div>
              </div>

              {coursesSubTab === "courses" ? (
                <CoursePerformanceTable
                  courses={data?.course_analytics || []}
                  loading={loading}
                  onSelectCourse={openCourseModal}
                />
              ) : (
                <InstructorPerformanceTable
                  instructors={data?.instructor_analytics || []}
                  loading={loading}
                />
              )}
            </div>
          </div>
        )}

        {/* TAB 4: LEARNERS & GROWTH */}
        {activeTab === "learners" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Total Learners"
                value={(summary.total_learners || 0).toLocaleString()}
                sub="Registered learner accounts"
                icon={Users}
                to="/admin/users"
              />
              <StatCard
                label="Active Accounts"
                value={(learnerGrowth.active_learners || 0).toLocaleString()}
                sub="In good standing"
                icon={UserCheck}
                valueColor="text-emerald-700"
              />
              <StatCard
                label="Suspended Accounts"
                value={(learnerGrowth.suspended_learners || 0).toLocaleString()}
                sub="Restricted access"
                icon={UserX}
                valueColor={(learnerGrowth.suspended_learners || 0) > 0 ? "text-rose-600" : "text-slate-900"}
              />
              <StatCard
                label="Certified Learners"
                value={certifiedLearnersCount.toLocaleString()}
                sub={`${summary.total_certificates || 0} certificates issued`}
                icon={Award}
              />
            </div>

            <StudentRegistrationChart
              trends={data?.monthly_trends}
              learnerGrowth={learnerGrowth}
              loading={loading}
            />

            <LearnerPerformanceTable
              learners={data?.learners_analytics || []}
              loading={loading}
              onSelectLearner={openLearnerModal}
            />
          </div>
        )}
      </div>

      {/* Course Learners Drill-Down Modal */}
      <CourseLearnersModal
        isOpen={!!selectedCourseId}
        onClose={closeModals}
        courseId={selectedCourseId}
        onBack={
          drillBack?.type === "learner"
            ? () => {
                const targetId = drillBack.id;
                setDrillBack(null);
                updateParams({ learnerId: targetId, courseId: null });
              }
            : null
        }
        backLabel={drillBack?.label || "Back to Learner"}
        onSelectLearner={(userId) => {
          setDrillBack({
            type: "course",
            id: selectedCourseId,
            label: "Back to Course Learners",
          });
          updateParams({ learnerId: userId, courseId: null });
        }}
      />

      {/* Learner Courses Drill-Down Modal */}
      <LearnerCoursesModal
        isOpen={!!selectedLearnerId}
        onClose={closeModals}
        userId={selectedLearnerId}
        onBack={
          drillBack?.type === "course"
            ? () => {
                const targetId = drillBack.id;
                setDrillBack(null);
                updateParams({ courseId: targetId, learnerId: null });
              }
            : null
        }
        backLabel={drillBack?.label || "Back to Course"}
        onSelectCourse={(courseId) => {
          setDrillBack({
            type: "learner",
            id: selectedLearnerId,
            label: "Back to Learner Courses",
          });
          updateParams({ courseId, learnerId: null });
        }}
      />
    </AdminLayout>
  );
};

export default Analytics;
