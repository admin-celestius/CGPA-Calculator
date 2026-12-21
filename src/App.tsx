import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HISTORY_KEY, inputsFromHash, inputsToHash, mergeHistory, parseHistory, serializeHistory, type CalculatorInputs, type HistoryEntry, type Subject } from "@/lib/history";
import { ArrowUpRight, Link2, MessageCircle, Minus, Plus, RotateCcw, Snowflake, Trash2 } from "lucide-react";
import { burst, CountUp, PressSparks, SnowScratch } from "@/components/effects";
import { Mascot, SantaHat, Snow, SnowCap } from "@/components/winter";

const WIDE = "(min-width: 1100px)";
const SNOW_KEY = "celestius-gpa-snow";
const watchWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const readSnow = () => {
  try { return localStorage.getItem(SNOW_KEY) !== "off"; } catch { return true; }
};

export default function App() {
  const [subjects, setSubjects] = useState<Subject[]>([{ name: "", credits: 0, grade: "" }]);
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
  const [snowing, setSnowing] = useState(readSnow);
  const toggleSnow = () => {
    setSnowing(!snowing);
    try { localStorage.setItem(SNOW_KEY, snowing ? "off" : "on"); } catch { /* The choice just is not remembered. */ }
  };

  // Counts calculations, so the result animation replays on every press.
  const [run, setRun] = useState(0);
  const results = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const box = results.current;
    if (!run || !box) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
    const timer = setTimeout(() => {
      const { left, top, width, height } = box.getBoundingClientRect();
      burst(left + width / 4, top + height / 2, 14, 70);
      burst(left + (width * 3) / 4, top + height / 2, 14, 70);
    }, 500);
    return () => clearTimeout(timer);
  }, [run]);

  const loadInputs = (inputs: CalculatorInputs) => {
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
    const blank = [{ name: "", credits: 0, grade: "" }];
    // A second tap on an empty form must not replace the saved copy.
    const empty = previousCGPA === 0 && subjects.every((subject) => !subject.name && !subject.credits && !subject.grade);
    if (!empty) setCleared({ inputs: { name: semesterName, subjects, previousCGPA }, sgpa, cgpa, blank });
    else if (canUndo) return;
    setSubjects(blank);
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
    setSubjects([...subjects, { name: "", credits: 0, grade: "" }]);
  };

  const removeSubject = (index: number) => {
    setSubjects(subjects.filter((_, i) => i !== index));
  };

  const handleSubjectChange = (index: number, field: keyof Subject, value: string | number) => {
    const newSubjects = [...subjects];
    newSubjects[index] = { ...newSubjects[index], [field]: value };
    setSubjects(newSubjects);
  };

  const calculateGPA = () => {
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
      {snowing && <><Snow /><SnowScratch /></>}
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
          <button type="button" className="icon-btn snow-toggle" aria-pressed={snowing} aria-label="Falling snow" title={snowing ? "Remove snow" : "Let it snow"} onClick={toggleSnow}>
            <Snowflake size={18} aria-hidden="true" />
          </button>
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
          <label className="field-label" htmlFor="semesterName">Semester name</label>
          <input id="semesterName" className="field" value={semesterName} onChange={(e) => setSemesterName(e.target.value)} />

          <ol className="subjects">
            {subjects.map((subject, index) => (
              <li key={index} className="subject">
                <div className="subject-top">
                  <input
                    className="field"
                    aria-label={`Subject ${index + 1} name`}
                    placeholder={`Subject ${index + 1}`}
                    enterKeyHint="done"
                    value={subject.name}
                    onChange={(e) => handleSubjectChange(index, "name", e.target.value)}
                  />
                  <button type="button" className="icon-btn" aria-label={`Remove subject ${index + 1}`} onClick={() => removeSubject(index)} disabled={subjects.length === 1}>
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
                <div className="subject-bottom">
                  <div className="stepper">
                    <span className="mini-label" aria-hidden="true">Credits</span>
                    <div>
                      <button type="button" aria-label={`Subject ${index + 1}: one credit less`} disabled={subject.credits <= 0} onClick={() => handleSubjectChange(index, "credits", Math.max(0, subject.credits - 1))}>
                        <Minus size={16} aria-hidden="true" />
                      </button>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        aria-label={`Subject ${index + 1} credits`}
                        placeholder="0"
                        value={subject.credits || ""}
                        onChange={(e) => handleSubjectChange(index, "credits", Number(e.target.value) || 0)}
                      />
                      <button type="button" aria-label={`Subject ${index + 1}: one credit more`} onClick={() => handleSubjectChange(index, "credits", subject.credits + 1)}>
                        <Plus size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <fieldset className="grades">
                    <legend className="mini-label">Grade</legend>
                    <div>
                      {Object.keys(gradePoints).map((grade) => (
                        <label key={grade} className="chip">
                          <input type="radio" name={`grade-${index}`} value={grade} checked={subject.grade === grade} onChange={() => handleSubjectChange(index, "grade", grade)} />
                          <span>{grade === "RE" ? "F" : grade}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-dashed" onClick={addSubject}>
            <Plus size={16} aria-hidden="true" /> Add subject
          </button>

          <label className="field-label" htmlFor="previousCGPA">Previous CGPA</label>
          <input
            id="previousCGPA"
            className="field"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="Leave empty for your first semester"
            value={previousCGPA || ""}
            onChange={(e) => setPreviousCGPA(Number(e.target.value) || 0)}
          />

          <dl ref={results} className="results" aria-live="polite">
            {([["SGPA", sgpa], ["CGPA", cgpa]] as const).map(([label, value]) => (
              <div key={`${label}-${run}`} className={value === null ? undefined : "is-revealed"}>
                <dt>{label}</dt>
                <dd>{value === null ? "-.--" : <CountUp value={value} />}</dd>
              </div>
            ))}
          </dl>

          <div className="actions">
            <button type="button" className="btn btn-primary" disabled={!ready} onClick={calculateGPA}>Calculate GPA</button>
          </div>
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

      <footer className="shell foot">Built by Celestius, Chennai Institute of Technology</footer>
    </div>
  );
}
