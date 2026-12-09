import { useState } from "react";

import { type CertificateOptions, exportCertificate } from "../../lib/certificate";

type Props = {
    job: { address: string };
    onClose: () => void;
    onDone: (message: string) => void;
};

const INPUT =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900";

function todayIso() {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");

    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export default function CertificateDialog({ job, onClose, onDone }: Props) {
    const [kind, setKind] = useState<CertificateOptions["kind"]>("compliance");
    const [address, setAddress] = useState(job.address);
    const [date, setDate] = useState(todayIso());
    const [works, setWorks] = useState("timber framing");
    const [voidClause, setVoidClause] = useState(false);
    const [applicationNo, setApplicationNo] = useState("");

    const complete = address.trim() && date && (kind === "compliance" || applicationNo.trim());

    function download() {
        exportCertificate(
            kind === "compliance"
                ? { kind, address: address.trim(), date, works, voidClause }
                : { kind, address: address.trim(), date, applicationNo: applicationNo.trim() },
        );
        onDone("Certificate downloaded.");
        onClose();
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
                <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900">Certificate</h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Made as a PDF in the same layout as your Word certificates. Sign it after.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg px-2 py-1 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        aria-label="Close dialog"
                    >
                        ×
                    </button>
                </div>

                <div className="space-y-4">
                    <label className="block text-sm font-medium text-gray-700">
                        Certificate
                        <select
                            className={`${INPUT} mt-1`}
                            value={kind}
                            onChange={(event) => setKind(event.target.value as CertificateOptions["kind"])}
                        >
                            <option value="compliance">Timber compliance certificate (AS 1684.2)</option>
                            <option value="framing">Framing certificate (BCA Class 1 &amp; 10)</option>
                        </select>
                    </label>

                    <label className="block text-sm font-medium text-gray-700">
                        Property address
                        <input className={`${INPUT} mt-1`} value={address} onChange={(e) => setAddress(e.target.value)} />
                    </label>

                    <label className="block text-sm font-medium text-gray-700">
                        Date
                        <input type="date" className={`${INPUT} mt-1`} value={date} onChange={(e) => setDate(e.target.value)} />
                    </label>

                    {kind === "compliance" ? (
                        <>
                            <label className="block text-sm font-medium text-gray-700">
                                Works
                                <select className={`${INPUT} mt-1`} value={works} onChange={(e) => setWorks(e.target.value)}>
                                    <option value="timber framing">Timber framing</option>
                                    <option value="wall and roof timber framing">Wall and roof timber framing</option>
                                </select>
                            </label>

                            <label className="flex items-start gap-2 text-sm text-gray-700">
                                <input
                                    type="checkbox"
                                    className="mt-0.5"
                                    checked={voidClause}
                                    onChange={(e) => setVoidClause(e.target.checked)}
                                />
                                Add the void-area cracking responsibility sentence
                            </label>
                        </>
                    ) : (
                        <label className="block text-sm font-medium text-gray-700">
                            CC or CDC application no.
                            <input
                                className={`${INPUT} mt-1`}
                                value={applicationNo}
                                onChange={(e) => setApplicationNo(e.target.value)}
                                placeholder="e.g. CC2024-93"
                            />
                        </label>
                    )}
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={download}
                        disabled={!complete}
                        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                    >
                        Download PDF
                    </button>
                </div>
            </div>
        </div>
    );
}
