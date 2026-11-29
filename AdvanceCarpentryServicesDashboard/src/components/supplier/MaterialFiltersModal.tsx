import { useEffect } from "react";

import {
    COST_LABELS,
    CREDIT_LABELS,
    DIFFERENCE_LABELS,
    NO_FILTERS,
    type MaterialFilters,
} from "../../lib/materialPrices";

type Props = {
    filters: MaterialFilters;
    onChange: (filters: MaterialFilters) => void;
    onClose: () => void;
    statuses: string[];
    suppliers: string[];
    matching: number;
};

const FIELD =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-500 focus:ring-2 focus:ring-gray-200";
const LEGEND = "mb-2 text-sm font-semibold text-gray-900";

// Changes apply straight away; the footer shows how many jobs are left.
export default function MaterialFiltersModal({
    filters,
    onChange,
    onClose,
    statuses,
    suppliers,
    matching,
}: Props) {
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };

        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const set = (changes: Partial<MaterialFilters>) => onChange({ ...filters, ...changes });

    const input = (
        key: "from" | "to" | "quotedMin" | "quotedMax" | "invoicedMin" | "invoicedMax",
        label: string,
        type: "date" | "number",
    ) => (
        <label className="block flex-1 text-xs text-gray-500">
            {label}
            <input
                type={type}
                step={type === "number" ? "0.01" : undefined}
                value={filters[key]}
                onChange={(event) => set({ [key]: event.target.value })}
                className={`mt-1 ${FIELD}`}
            />
        </label>
    );

    // Tick several; none ticked means all.
    const multi = (key: "statuses" | "suppliers", title: string, options: string[]) => (
        <fieldset>
            <legend className={LEGEND}>
                {title}
                <span className="ml-2 text-xs font-normal text-gray-500">
                    {filters[key].length === 0 ? "all" : `${filters[key].length} selected`}
                </span>
            </legend>
            <div className="flex max-h-32 flex-wrap gap-x-4 gap-y-2 overflow-y-auto">
                {options.map((option) => (
                    <label key={option} className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                            type="checkbox"
                            checked={filters[key].includes(option)}
                            onChange={(event) =>
                                set({
                                    [key]: event.target.checked
                                        ? [...filters[key], option]
                                        : filters[key].filter((item) => item !== option),
                                })
                            }
                        />
                        {option}
                    </label>
                ))}
            </div>
        </fieldset>
    );

    const select = (
        key: "difference" | "cost" | "credit",
        title: string,
        labels: Record<string, string>,
    ) => (
        <label className="block text-sm font-semibold text-gray-900">
            {title}
            <select
                value={filters[key]}
                onChange={(event) => set({ [key]: event.target.value })}
                className={`mt-2 font-normal ${FIELD}`}
            >
                {Object.entries(labels).map(([value, label]) => (
                    <option key={value} value={value}>
                        {label}
                    </option>
                ))}
            </select>
        </label>
    );

    return (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Filters"
                className="flex max-h-full w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl"
            >
                <h2 className="border-b border-gray-200 px-6 py-4 text-lg font-semibold text-gray-900">
                    Filters
                </h2>

                <div className="space-y-5 overflow-y-auto px-6 py-4">
                    <fieldset>
                        <legend className={LEGEND}>Date added</legend>
                        <div className="flex gap-3">
                            {input("from", "From", "date")}
                            {input("to", "To", "date")}
                        </div>
                    </fieldset>

                    {multi("statuses", "Status", statuses)}
                    {multi("suppliers", "Supplier", suppliers)}

                    <fieldset>
                        <legend className={LEGEND}>Quoted amount</legend>
                        <div className="flex gap-3">
                            {input("quotedMin", "Min $", "number")}
                            {input("quotedMax", "Max $", "number")}
                        </div>
                    </fieldset>

                    <fieldset>
                        <legend className={LEGEND}>Invoiced amount</legend>
                        <div className="flex gap-3">
                            {input("invoicedMin", "Min $", "number")}
                            {input("invoicedMax", "Max $", "number")}
                        </div>
                    </fieldset>

                    {select("difference", "Difference", DIFFERENCE_LABELS)}
                    {select("cost", "Supplier cost", COST_LABELS)}
                    {select("credit", "Credit notes", CREDIT_LABELS)}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 px-6 py-4">
                    <p className="mr-auto text-sm text-gray-500">
                        {matching} job{matching === 1 ? "" : "s"} match
                    </p>
                    <button
                        type="button"
                        onClick={() => onChange(NO_FILTERS)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                        Clear all
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
