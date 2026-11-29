import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";

import { JOB_STATUS_LIST } from "../components/layout/NewQuoteModal";
import MaterialFiltersModal from "../components/supplier/MaterialFiltersModal";
import { DifferenceText } from "../components/supplier/SupplierCostCard";
import { useFeedback } from "../components/ui/Feedback";
import { TableSkeleton } from "../components/ui/Skeleton";
import { formatCurrency, formatDate } from "../lib/format";
import {
    NO_FILTERS,
    describeFilters,
    exportMaterialReport,
    hasCost,
    matchesFilters,
    quoteTotals,
    supplierNames,
    type MaterialFilters,
    type MaterialJob as Job,
} from "../lib/materialPrices";
import { invoicedTotal, quoteDifference } from "../lib/supplierCost";
import { useDocumentTitle } from "../lib/useDocumentTitle";

export default function MaterialPricesPage() {
    useDocumentTitle("Material Prices");
    const { toast } = useFeedback();
    const [jobs, setJobs] = useState<Job[] | null>(null);
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState<MaterialFilters>(NO_FILTERS);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [newestFirst, setNewestFirst] = useState(true);

    useEffect(() => {
        fetch("/api/quoted-jobs")
            .then((response) => response.json())
            .then((data) => setJobs(Array.isArray(data) ? data : []))
            .catch(() => {
                setJobs([]);
                toast({ message: "Couldn't load the jobs. Try refreshing the page.", tone: "error" });
            });
    }, [toast]);

    // Jobs that have moved past "Quoted": the ones materials are being bought for.
    // `date` is on every job (when it was entered), so it's the one to sort by.
    const rows = useMemo(
        () =>
            (jobs ?? [])
                .filter((job) => (job.status ?? "Quoted") !== "Quoted")
                .sort((a, b) =>
                    newestFirst
                        ? String(b.date).localeCompare(String(a.date))
                        : String(a.date).localeCompare(String(b.date)),
                ),
        [jobs, newestFirst],
    );

    const shown = useMemo(() => {
        const term = search.trim().toLowerCase();

        return rows.filter(
            (job) =>
                matchesFilters(job, filters) &&
                (!term ||
                    job.address.toLowerCase().includes(term) ||
                    job.name.toLowerCase().includes(term) ||
                    (job.supplierCost?.supplier ?? "").toLowerCase().includes(term)),
        );
    }, [rows, search, filters]);

    const totals = useMemo(() => quoteTotals(shown), [shown]);
    const suppliers = useMemo(() => supplierNames(rows), [rows]);
    const active = describeFilters(filters);

    if (jobs === null) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <TableSkeleton rows={8} columns={5} />
            </div>
        );
    }

    return (
        <div>
            <div className="mb-8">
                <p className="text-sm font-medium text-gray-500">Material Prices</p>
                <h1 className="mt-1 text-3xl font-semibold text-gray-900">Supplier costs</h1>
                <p className="mt-2 text-gray-600">
                    What each supplier quoted against what they've invoiced, for every job past the quote stage.
                    Open a job to enter or change them.
                </p>
            </div>

            <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 px-6 py-4">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search address, client or supplier..."
                        className="w-full max-w-md rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-gray-500 focus:ring-2 focus:ring-gray-200"
                    />

                    <button
                        type="button"
                        onClick={() => setFiltersOpen(true)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                        Filters{active.length > 0 ? ` (${active.length})` : ""}
                    </button>

                    {active.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setFilters(NO_FILTERS)}
                            className="text-sm font-medium text-blue-600 hover:underline"
                        >
                            Clear
                        </button>
                    )}

                    <p className="ml-auto text-sm text-gray-500">
                        {shown.length} of {rows.length} jobs
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            exportMaterialReport(shown, [
                                ...(search.trim() ? [`Search: ${search.trim()}`] : []),
                                ...active,
                            ])
                        }
                        disabled={shown.length === 0}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-40"
                    >
                        Print report
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                                <th className="px-6 py-3 font-semibold">Address</th>
                                <th className="px-6 py-3 font-semibold" aria-sort={newestFirst ? "descending" : "ascending"}>
                                    <button
                                        type="button"
                                        onClick={() => setNewestFirst((value) => !value)}
                                        title="Sort by date"
                                        className="font-semibold uppercase tracking-wide hover:text-gray-900"
                                    >
                                        Date {newestFirst ? "↓" : "↑"}
                                    </button>
                                </th>
                                <th className="px-6 py-3 font-semibold">Status</th>
                                <th className="px-6 py-3 font-semibold">Supplier</th>
                                <th className="px-6 py-3 text-right font-semibold">Quoted</th>
                                <th className="px-6 py-3 text-right font-semibold">Invoiced</th>
                                <th className="px-6 py-3 text-right font-semibold">Difference</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-200">
                            {shown.map((job) => {
                                const cost = job.supplierCost;
                                const entered = hasCost(job);

                                return (
                                    <tr key={job.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4">
                                            <NavLink
                                                to={`/jobs/${job.id}`}
                                                className="font-medium text-gray-900 hover:underline"
                                            >
                                                {job.address || job.name}
                                            </NavLink>
                                            <p className="text-xs text-gray-500">
                                                {job.name}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-6 py-4 text-gray-500">{formatDate(job.date)}</td>

                                        <td className="whitespace-nowrap px-6 py-4">
                                            <span className="rounded-full border border-gray-300 bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                                                {job.status}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 text-gray-700">{cost?.supplier || "—"}</td>

                                        <td className="whitespace-nowrap px-6 py-4 text-right text-gray-700">
                                            {cost?.quotedAmount != null ? formatCurrency(cost.quotedAmount) : "—"}
                                        </td>

                                        <td className="whitespace-nowrap px-6 py-4 text-right text-gray-700">
                                            {entered ? formatCurrency(invoicedTotal(cost)) : "—"}
                                        </td>

                                        <td className="whitespace-nowrap px-6 py-4 text-right">
                                            <DifferenceText difference={quoteDifference(cost)} />
                                        </td>
                                    </tr>
                                );
                            })}

                            {shown.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-sm text-gray-500">
                                        No jobs match.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                        {totals.count > 0 && (
                            <tfoot className="border-t-2 border-gray-200 bg-gray-50 text-sm font-semibold text-gray-900">
                                <tr>
                                    <td className="px-6 py-3" colSpan={4}>
                                        Total · {totals.count} job{totals.count === 1 ? "" : "s"} with a quote
                                    </td>
                                    <td className="px-6 py-3 text-right">{formatCurrency(totals.quoted)}</td>
                                    <td className="px-6 py-3 text-right">{formatCurrency(totals.invoiced)}</td>
                                    <td className="px-6 py-3 text-right">
                                        <DifferenceText difference={totals.difference} />
                                    </td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </section>

            {filtersOpen && (
                <MaterialFiltersModal
                    filters={filters}
                    onChange={setFilters}
                    onClose={() => setFiltersOpen(false)}
                    statuses={JOB_STATUS_LIST.filter((status) => status !== "Quoted")}
                    suppliers={suppliers}
                    matching={shown.length}
                />
            )}
        </div>
    );
}
