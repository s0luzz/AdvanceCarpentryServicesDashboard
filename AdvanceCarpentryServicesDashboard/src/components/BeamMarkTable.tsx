import { useState } from "react";

export type BeamMark = { id: string; mark: string; beamTypeId: string };
type BeamTypeOption = { id: string; name: string; kgPerMetre: number };

type Props = {
  marks: BeamMark[];
  beamTypes: BeamTypeOption[];
  onCreateType: (name: string, kgPerMetre: number) => Promise<BeamTypeOption>;
  onSave: (marks: BeamMark[]) => void;
  onClose: () => void;
};

const NEW_TYPE = "__new__";
const field = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

// The drawing's beam schedule: SB1 = 310UB46.2, SB2 = ... Typed once, then the
// beam dialog offers the marks so each beam is one pick.
export default function BeamMarkTable({ marks, beamTypes, onCreateType, onSave, onClose }: Props) {
  const [rows, setRows] = useState<BeamMark[]>(
    marks.length ? marks : [{ id: crypto.randomUUID(), mark: "SB1", beamTypeId: "" }],
  );
  const [newTypeRow, setNewTypeRow] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newKg, setNewKg] = useState("");
  const [error, setError] = useState("");
  const sorted = [...beamTypes].sort((a, b) => a.name.localeCompare(b.name) || a.kgPerMetre - b.kgPerMetre);

  const update = (id: string, patch: Partial<BeamMark>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const addRow = () => {
    // Continue the numbering: SB3 -> SB4.
    const last = rows[rows.length - 1]?.mark.match(/^(.*?)(\d+)$/);

    setRows([
      ...rows,
      { id: crypto.randomUUID(), mark: last ? `${last[1]}${Number(last[2]) + 1}` : "", beamTypeId: "" },
    ]);
  };

  async function createType(rowId: string) {
    const kg = Number(newKg);

    if (!newName.trim() || !Number.isFinite(kg) || kg <= 0) {
      setError("Enter a name and a positive kg/m value.");

      return;
    }

    try {
      const created = await onCreateType(newName.trim(), kg);

      update(rowId, { beamTypeId: created.id });
      setNewTypeRow(null);
      setNewName("");
      setNewKg("");
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to create beam type.");
    }
  }

  function save() {
    const filled = rows.filter((row) => row.mark.trim() || row.beamTypeId);
    const seen = new Set<string>();

    for (const row of filled) {
      const key = row.mark.trim().toLowerCase();

      if (!key || !row.beamTypeId) {
        setError("Every row needs a mark and a beam type.");

        return;
      }

      if (seen.has(key)) {
        setError(`${row.mark.trim()} is used twice.`);

        return;
      }

      seen.add(key);
    }

    onSave(filled.map((row) => ({ ...row, mark: row.mark.trim() })));
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-semibold text-slate-900">Beam table</h2>
        <p className="mt-1 text-sm text-slate-500">
          What each mark on the drawing is. Pick the beam when measuring and it is labelled and reported by mark.
        </p>

        <div className="mt-5 grid grid-cols-[6rem_1fr_5rem_2rem] gap-2 text-xs font-semibold uppercase text-slate-500">
          <span>Mark</span>
          <span>Beam type</span>
          <span>kg/m</span>
          <span />
        </div>

        <div className="mt-2 space-y-2">
          {rows.map((row) => {
            const type = beamTypes.find((item) => item.id === row.beamTypeId);

            return (
              <div key={row.id}>
                <div className="grid grid-cols-[6rem_1fr_5rem_2rem] items-center gap-2">
                  <input
                    value={row.mark}
                    onChange={(event) => update(row.id, { mark: event.target.value })}
                    placeholder="SB1"
                    className={field}
                  />
                  <select
                    value={newTypeRow === row.id ? NEW_TYPE : row.beamTypeId}
                    onChange={(event) => {
                      if (event.target.value === NEW_TYPE) {
                        setNewTypeRow(row.id);
                      } else {
                        setNewTypeRow(null);
                        update(row.id, { beamTypeId: event.target.value });
                      }
                    }}
                    className={field}
                  >
                    <option value="">Choose beam…</option>
                    {sorted.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.kgPerMetre} kg/m)
                      </option>
                    ))}
                    <option value={NEW_TYPE}>+ New beam type…</option>
                  </select>
                  <span className="text-sm text-slate-700">{type ? type.kgPerMetre : ""}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${row.mark || "row"}`}
                    onClick={() => setRows(rows.filter((item) => item.id !== row.id))}
                    className="text-lg text-slate-400 hover:text-red-600"
                  >
                    ×
                  </button>
                </div>

                {newTypeRow === row.id && (
                  <div className="mt-2 flex gap-2 pl-[6.5rem]">
                    <input
                      value={newName}
                      onChange={(event) => setNewName(event.target.value)}
                      placeholder="e.g. 150UB18"
                      className={field}
                      autoFocus
                    />
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={newKg}
                      onChange={(event) => setNewKg(event.target.value)}
                      placeholder="kg/m"
                      className={`${field} w-28`}
                    />
                    <button
                      type="button"
                      onClick={() => void createType(row.id)}
                      className="rounded-lg bg-orange-600 px-3 py-2 text-sm font-medium text-white"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button type="button" onClick={addRow} className="mt-3 text-sm font-semibold text-orange-700 hover:underline">
          + Add mark
        </button>

        {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white"
          >
            Save table
          </button>
        </div>
      </div>
    </div>
  );
}
