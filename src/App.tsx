import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HISTORY_KEY, inputsFromHash, inputsToHash, mergeHistory, parseHistory, serializeHistory, type CalculatorInputs, type HistoryEntry, type Subject } from "@/lib/history";
import { ArrowUpRight, Link2, MessageCircle, TriangleAlert, Plus, RotateCcw, Trash2 } from "lucide-react";
import { burst, CountUp, PressSparks, SnowScratch } from "@/components/effects";
import { Mascot, SantaHat, SnowCap } from "@/components/winter";
import { Dropdown } from "@/components/dropdown";

const WIDE = "(min-width: 1100px)";
const watchWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const newSubject = (number: number): Subject => ({ name: `Subject ${number}`, credits: 0, grade: "" });
// An untouched row still has the name it was given.
const isBlank = (subject: Subject) => !subject.credits && !subject.grade && /^(Subject \d+)?$/.test(subject.name);

export default function App() {
  const [subjects, setSubjects] = useState<Subject[]>(() => [newSubject(1)]);
  const [sgpa, setSGPA] = useState<number | null>(null);
  const [cgpa, setCGPA] = useState<number | null>(null);
  const [previousCGPA, setPreviousCGPA] = useState<number>(0);

  const [semesterName, setSemesterName] = useState("Semester 1");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [storageError, setStorageError] = useState("");
  const historyRef = useRef<HistoryEntry[]>([]);

  // Statues are only mounted on wide screens, so phones never download them.
  const wide = useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches);
  // Counts calculations, so the result animation replays on every press.
  const [run, setRun] = useState(0);
  const results = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const box = results.current;
    if (!run || !box) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "nearest" });
    const timer = setTimeout(() => {
      const { left, top, width, height } = box.getBoundingClientRect();
      burst(left + width / 4, top + height / 2, 14, 70);
      burst(left + (width * 3) / 4, top + height / 2, 14, 70);
    }, 500);
    return () => clearTimeout(timer);
  }, [run]);

  const loadInputs = (inputs: CalculatorInputs) => {
    setChecked(false);
    setSemesterName(inputs.name);
    setSubjects(inputs.subjects.map((subject) => ({ ...subject })));
    setPreviousCGPA(inputs.previousCGPA);
    setSGPA(null);
    setCGPA(null);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      const entries = saved ? mergeHistory([], parseHistory(JSON.parse(saved))) : [];
      historyRef.current = entries;
      setHistory(entries);
      const numbers = entries.map((entry) => Number(/^Semester (\d+)$/.exec(entry.name)?.[1]) || 0);
      setSemesterName(`Semester ${Math.max(0, ...numbers) + 1}`);
    } catch {
      setStorageError("Saved history could not be read. Starting with empty history.");
    }
    setReady(true);
    const loadHash = () => {
      try {
        const inputs = inputsFromHash(window.location.hash);
        if (inputs) loadInputs(inputs);
      } catch {
        setMessage("This share link is invalid. Calculator inputs were not changed.");
      }
    };
    loadHash();
    window.addEventListener("hashchange", loadHash);
    try {
      if (navigator.storage?.persist) void navigator.storage.persist().catch(() => {});
    } catch { /* Persistence is optional; history still works without it. */ }
    return () => window.removeEventListener("hashchange", loadHash);
  }, []);

  const saveHistory = (entries: HistoryEntry[]) => {
    historyRef.current = entries;
    setHistory(entries);
    try {
      localStorage.setItem(HISTORY_KEY, serializeHistory(entries));
      setStorageError("");
    } catch {
      setStorageError("History could not be saved in this browser.");
    }
  };

  const buildShareUrl = () => {
    const url = new URL(window.location.href);
    url.hash = inputsToHash({ name: semesterName, subjects, previousCGPA });
    return url;
  };

  const shareOnWhatsApp = () => {
    try {
      const text = `My ${semesterName.trim() || "semester"} on the Celestius GPA Calculator: ${buildShareUrl().href}`;
      // Opened directly from the tap, so browsers do not block it.
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    } catch {
      setMessage("The share link could not be created.");
    }
  };

  const copyLink = async () => {
    try {
      const url = buildShareUrl();
      window.history.replaceState(null, "", url);
      try {
        await navigator.clipboard.writeText(url.href);
        setMessage("Link copied to clipboard.");
      } catch {
        setMessage("Link is ready. Copy the URL from your address bar.");
      }
    } catch {
      setMessage("The share link could not be created.");
    }
  };

  const gradePoints: { [key: string]: number } = {
    O: 10,
    "A+": 9,
    A: 8,
    "B+": 7,
    B: 6,
    C: 5,
    RE: 0,
  };

  // What "Reset form" cleared, kept so it can be brought back until new typing starts.
  const [cleared, setCleared] = useState<{ inputs: CalculatorInputs; sgpa: number | null; cgpa: number | null; blank: Subject[] } | null>(null);
  const canUndo = cleared !== null && subjects === cleared.blank && previousCGPA === 0;

  const resetForm = () => {
    const blank = [newSubject(1)];
    // A second tap on an empty form must not replace the saved copy.
    const empty = previousCGPA === 0 && subjects.every(isBlank);
    if (!empty) setCleared({ inputs: { name: semesterName, subjects, previousCGPA }, sgpa, cgpa, blank });
    else if (canUndo) return;
    setSubjects(blank);
    setChecked(false);
    setPreviousCGPA(0);
    setSGPA(null);
    setCGPA(null);
    setMessage("Form cleared. Your history is unchanged.");
    // Otherwise reloading a shared link would fill the form again.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  const undoReset = () => {
    if (!cleared) return;
    loadInputs(cleared.inputs);
    setSGPA(cleared.sgpa);
    setCGPA(cleared.cgpa);
    setCleared(null);
    setMessage("Form restored.");
  };

  const addSubject = () => {
    // Counting on from the highest number avoids two rows with the same name after a delete.
    const highest = Math.max(subjects.length, ...subjects.map((subject) => Number(/^Subject (\d+)$/.exec(subject.name)?.[1]) || 0));
    setSubjects([...subjects, newSubject(highest + 1)]);
  };

  const removeSubject = (index: number) => {
    setSubjects(subjects.filter((_, i) => i !== index));
  };

  const handleSubjectChange = (index: number, field: keyof Subject, value: string | number) => {
    const newSubjects = [...subjects];
    newSubjects[index] = { ...newSubjects[index], [field]: value };
    setSubjects(newSubjects);
  };

  const gradeLabel = (grade: string) => (grade === "RE" ? "F" : grade);

  // Problems that would make the result wrong, listed in a popup.
  const alertBox = useRef<HTMLDialogElement>(null);
  const [problems, setProblems] = useState<{ name: string; missing: string[] }[]>([]);
  // Empty fields are only marked after a first attempt to calculate.
  const [checked, setChecked] = useState(false);

  const findProblems = () => {
    const found: { name: string; missing: string[] }[] = [];
    subjects.forEach((subject, index) => {
      const missing = [!(subject.credits > 0) && "Credits", gradePoints[subject.grade] === undefined && "Grade"].filter((item) => item !== false);
      if (missing.length) found.push({ name: subject.name.trim() || `Subject ${index + 1}`, missing });
    });
    if (previousCGPA < 0 || previousCGPA > 10) found.push({ name: "Previous CGPA", missing: ["0 to 10"] });
    return found;
  };

  // Once the popup closes, take the student straight to the first gap.
  const showFirstProblem = () => {
    const field = document.querySelector<HTMLElement>("[data-invalid]") ?? document.getElementById("previousCGPA");
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const calculateGPA = () => {
    const found = findProblems();
    setChecked(found.length > 0);
    if (found.length) {
      // An older result must not look like it belongs to these inputs.
      setSGPA(null);
      setCGPA(null);
      setProblems(found);
      alertBox.current?.showModal();
      return;
    }
    setRun((count) => count + 1);
    let totalGradePoints = 0;
    let totalCredits = 0;

    subjects.forEach((subject) => {
      if (subject.credits > 0 && gradePoints[subject.grade] !== undefined) {
        totalGradePoints += subject.credits * gradePoints[subject.grade];
        totalCredits += subject.credits;
      }
    });

    const calculatedSGPA = totalCredits > 0 ? totalGradePoints / totalCredits : 0;
    setSGPA(Number.parseFloat(calculatedSGPA.toFixed(2)));

    const calculatedCGPA = previousCGPA > 0 ? (calculatedSGPA + previousCGPA) / 2 : calculatedSGPA;
    setCGPA(Number.parseFloat(calculatedCGPA.toFixed(2)));
    saveHistory(mergeHistory([{
      id: crypto.randomUUID(),
      name: semesterName.trim() || "Semester 1",
      savedAt: new Date().toISOString(),
      subjects: subjects.map((subject) => ({ ...subject })),
      previousCGPA,
      result: { sgpa: Number.parseFloat(calculatedSGPA.toFixed(2)), cgpa: Number.parseFloat(calculatedCGPA.toFixed(2)) },
    }], history));
  };


  return (
    <div className="page">
      <SnowScratch />
      <PressSparks />
      {wide && <><Mascot name="athena" /><Mascot name="hephaestus" /></>}

      <header className="shell topbar">
        <SnowCap />
        <div>
          <a href="https://celestius.in" target="_blank" rel="noreferrer" className="logo-wrap">
            <img src="/celestius-logo.png" alt="Celestius" width={482} height={139} />
            <SantaHat className="logo-hat" />
          </a>
          <p className="tagline">Innovate. Build. Collaborate</p>
        </div>
        <div className="topbar-actions">
          <a href="https://celestius.in" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" aria-label="celestius.in">
            <span>celestius.in</span> <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </header>

      <main className="shell">
        <div className="hero">
          <h1 aria-label="Know Your CGPA"><span>K</span>now <span>Y</span>our <span>C</span>GPA</h1>
          <p>Add this semester's subjects to get your SGPA and CGPA. Everything stays in your browser.</p>
        </div>

        <section className="panel" aria-label="Calculator">
          <div className="inline-field">
            <label className="field-label" htmlFor="semesterName">Semester</label>
            <input id="semesterName" className="field" value={semesterName} onChange={(e) => setSemesterName(e.target.value)} />
          </div>

          <div className="subject-head" aria-hidden="true">
            <span>Subject</span><span>Credits</span><span>Grade</span>
          </div>
          <ol className="subjects">
            {subjects.map((subject, index) => (
              <li key={index} className="subject">
                <input
                  className="field"
                  aria-label={`Subject ${index + 1} name`}
                  placeholder={`Subject ${index + 1}`}
                  onFocus={(e) => e.target.select()}
                  enterKeyHint="done"
                  value={subject.name}
                  onChange={(e) => handleSubjectChange(index, "name", e.target.value)}
                />
                <Dropdown
                  label={`Subject ${index + 1} credits`}
                  invalid={checked && !(subject.credits > 0)}
                  value={subject.credits ? String(subject.credits) : ""}
                  options={[{ value: "", label: "-" }, ...[1, 2, 3, 4].map((credits) => ({ value: String(credits), label: String(credits) }))]}
                  onChange={(value) => handleSubjectChange(index, "credits", Number(value))}
                />
                <Dropdown
                  label={`Subject ${index + 1} grade`}
                  invalid={checked && gradePoints[subject.grade] === undefined}
                  value={subject.grade}
                  options={[{ value: "", label: "-" }, ...Object.keys(gradePoints).map((grade) => ({ value: grade, label: gradeLabel(grade) }))]}
                  onChange={(value) => handleSubjectChange(index, "grade", value)}
                />
                <button type="button" className="icon-btn" aria-label={`Remove subject ${index + 1}`} onClick={() => removeSubject(index)} disabled={subjects.length === 1}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-dashed" onClick={addSubject}>
            <Plus size={16} aria-hidden="true" /> Add subject
          </button>

          <div className="inline-field">
            <label className="field-label" htmlFor="previousCGPA">Previous CGPA</label>
            <input
              id="previousCGPA"
              className="field"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="Optional"
              value={previousCGPA || ""}
              onChange={(e) => setPreviousCGPA(Number(e.target.value) || 0)}
            />
          </div>

          <div className="actions">
            <button type="button" className="btn btn-primary" disabled={!ready} onClick={calculateGPA}>Calculate GPA</button>
          </div>

          <dl ref={results} className="results" aria-live="polite">
            {([["SGPA", sgpa], ["CGPA", cgpa]] as const).map(([label, value]) => (
              <div key={`${label}-${run}`} className={value === null ? undefined : "is-revealed"}>
                <dt>{label}</dt>
                <dd>{value === null ? "-.--" : <CountUp value={value} />}</dd>
              </div>
            ))}
          </dl>

          <div className="share-row">
            <button type="button" className="btn btn-ghost" onClick={copyLink}>
              <Link2 size={16} aria-hidden="true" /> Copy link
            </button>
            <button type="button" className="btn btn-whatsapp" onClick={shareOnWhatsApp}>
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp
            </button>
          </div>
          <button type="button" className="btn btn-reset" onClick={resetForm}>
            <RotateCcw size={14} aria-hidden="true" /> Reset form
          </button>
          <p role="status" className="note">{message}</p>
          {canUndo && <button type="button" className="btn btn-ghost btn-sm undo" onClick={undoReset}>Undo reset</button>}
          {storageError && <p role="alert" className="note note-warn">{storageError}</p>}
        </section>

        <section aria-labelledby="history-title" className="panel">
          <div className="history-head">
            <h2 id="history-title">History</h2>
            <div>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!history.length} onClick={() => {
                if (window.confirm("Clear all calculation history? This cannot be undone.")) saveHistory([]);
              }}>Clear all</button>
            </div>
          </div>
          {!history.length && <p className="empty">No saved calculations yet.</p>}
          <ul className="history">
            {history.map((entry) => (
              <li key={entry.id}>
                <div className="history-info">
                  <p>{entry.name}</p>
                  <time dateTime={entry.savedAt}>{new Date(entry.savedAt).toLocaleString()}</time>
                </div>
                <p className="history-score">SGPA <b>{entry.result.sgpa.toFixed(2)}</b> CGPA <b>{entry.result.cgpa.toFixed(2)}</b></p>
                <div className="history-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => loadInputs(entry)}>Load</button>
                  <button type="button" className="icon-btn" aria-label={`Delete ${entry.name}`} onClick={() => saveHistory(history.filter((item) => item.id !== entry.id))}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <dialog ref={alertBox} className="popup" role="alertdialog" aria-labelledby="popup-title" aria-describedby="popup-text" onClose={showFirstProblem} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <form method="dialog">
          <div className="popup-icon" aria-hidden="true"><TriangleAlert size={30} /></div>
          <h2 id="popup-title">Almost there!</h2>
          <p id="popup-text">{problems.flatMap((problem) => problem.missing).length === 1 ? "One field needs" : `${problems.flatMap((problem) => problem.missing).length} fields need`} your attention for a correct result.</p>
          <ul>
            {problems.map((problem, index) => (
              <li key={index}>
                <span className="popup-name">{problem.name}</span>
                <span className="popup-tags">
                  {problem.missing.map((item) => <span key={item}>{item}</span>)}
                </span>
              </li>
            ))}
          </ul>
          <button className="btn btn-primary" autoFocus>Fill them now</button>
        </form>
      </dialog>

      <footer className="shell foot">Built by Celestius, Chennai Institute of Technology</footer>
    </div>
  );
}
