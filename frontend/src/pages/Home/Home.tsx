// CampusFlow AI — Home page.
//
// The main single-page layout: a profile sidebar plus a main announcement area
// (design §15, §16). This page owns all analysis state and the submit
// controller (T-21): it validates inputs, calls the backend API service
// (never Gemini directly), and manages loading/error/result state. It also
// assembles the full results view (T-26) with relevance-specific rendering.

import { useState } from "react";

import {
  AnnouncementInput,
  MAX_LENGTH,
  MIN_LENGTH,
} from "../../components/AnnouncementInput/AnnouncementInput";
import { Checklist } from "../../components/Checklist/Checklist";
import { DeadlineSection } from "../../components/DeadlineSection/DeadlineSection";
import { ErrorState } from "../../components/ErrorState/ErrorState";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { PersonalizedDecisionSummary } from "../../components/PersonalizedDecisionSummary/PersonalizedDecisionSummary";
import { PriorityDisplay } from "../../components/PriorityDisplay/PriorityDisplay";
import { StudentProfileForm } from "../../components/StudentProfileForm/StudentProfileForm";
import { WhatChangedSection } from "../../components/WhatChangedSection/WhatChangedSection";
import { analyzeAnnouncement } from "../../services/api";
import type {
  AnalyzeResponse,
  ChecklistItem,
  StudentProfile,
} from "../../types";
import styles from "./Home.module.css";

const STORAGE_KEY = "campusflow_profile";
const SAMPLE_PROFILE: StudentProfile = { name: "Demo Student", department: "CSE", specialization: "AI", year: 2, section: "A" };
const SAMPLES = {
  certification: { label: "AI certification", text: "All second-year CSE AI students must register for the AI certification examination before September 30. Registration is mandatory and opens on the college portal this week. Late registrations will not be accepted." },
  "lab-records": { label: "Laboratory records", text: "All first-year ECE students must submit their laboratory records to the department office by the end of this week. Records submitted after the deadline will incur a penalty." },
  placement: { label: "Placement drive", text: "All eligible students must register for the upcoming placement drive by October 15. Eligibility will be communicated separately. Interested students should keep their documents ready." },
} as const;
type Scenario = keyof typeof SAMPLES;

// Read a previously saved profile from localStorage (frontend-only, no auth).
function loadSavedProfile(): StudentProfile | null {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved) as StudentProfile;
  } catch {
    return null;
  }
}

function Home() {
  // Student profile — initialised from localStorage on page load.
  const [profile, setProfile] = useState<StudentProfile | null>(loadSavedProfile);
  // Raw announcement text pasted by the student.
  const [announcementText, setAnnouncementText] = useState<string>("");
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [scenario, setScenario] = useState<Scenario>("certification");
  const [accessCode, setAccessCode] = useState("");
  const [resultMode, setResultMode] = useState<"demo" | "live">("demo");
  // Whether an analysis request is in flight.
  const [isLoading, setIsLoading] = useState<boolean>(false);
  // User-friendly error message, or null when there is no error.
  const [error, setError] = useState<string | null>(null);
  // The analysis result from the backend, or null before/after a reset.
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  // Checklist items with frontend-only completion state.
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);

  // Keep Home's profile state in sync when the form reports a valid profile.
  function handleProfileChange(nextProfile: StudentProfile) {
    setProfile(nextProfile);
  }

  async function handleSubmit() {
    // Trim immediately before validating and sending (FR-01).
    const trimmed = mode === "demo" ? SAMPLES[scenario].text : announcementText.trim();
    const activeProfile = mode === "demo" ? (profile ?? SAMPLE_PROFILE) : profile;

    // Block submission on invalid input; show a validation error, no API call.
    if (!activeProfile) {
      setError("Please fill in and save your profile before analysing.");
      return;
    }
    if (mode === "live" && !accessCode.trim()) {
      setError("Enter the live AI access code, or switch to the public sample demo.");
      return;
    }
    if (trimmed.length < MIN_LENGTH) {
      setError(`The announcement must be at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setError(
        `The announcement must be ${MAX_LENGTH.toLocaleString()} characters or fewer.`,
      );
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await analyzeAnnouncement(trimmed, activeProfile, mode === "demo" ? {kind: "demo", scenario} : {kind: "live", accessCode: accessCode.trim()});
      setResultMode(mode);
      setResult(response);
      setChecklist(response.checklist);
    } catch (err) {
      // Show a user-visible message from the thrown Error.
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  // Toggle a checklist item's completed flag in frontend state only (design
  // §10.2). All other item fields are preserved and nothing is sent to the
  // backend.
  function toggleItem(id: string) {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    );
  }

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <section className={styles.section} aria-label="Student profile">
          <h2>Your Profile</h2>
          <StudentProfileForm onProfileChange={handleProfileChange} />
          <p>
            {profile
              ? `Saved profile: ${profile.name}`
              : "No profile saved yet. Demo uses CSE AI, Year 2, Section A."}
          </p>
        </section>
      </aside>

      <main className={styles.main}>
        <section className={styles.section} aria-label="Announcement input">
          <div className={styles.modeBox}>
            <label htmlFor="analysis-mode">Analysis mode</label>
            <select id="analysis-mode" value={mode} disabled={isLoading} onChange={(e) => {
              setMode(e.target.value as "demo" | "live"); setResult(null); setError(null); setAccessCode("");
            }}>
              <option value="demo">Public sample demo (free)</option>
              <option value="live">Protected live Gemini AI</option>
            </select>
            {mode === "demo" ? (
              <>
                <p>Choose a sample to explore the relevance engine. Extraction is prewritten; no live AI call is made. Uses your saved profile or the sample profile.</p>
                <label htmlFor="demo-scenario">Sample announcement</label>
                <select id="demo-scenario" value={scenario} disabled={isLoading} onChange={(e) => {setScenario(e.target.value as Scenario); setResult(null); setError(null);}}>
                  {Object.entries(SAMPLES).map(([key, sample]) => <option key={key} value={key}>{sample.label}</option>)}
                </select>
                <blockquote>{SAMPLES[scenario].text}</blockquote>
              </>
            ) : (
              <>
                <p>Live AI sends the announcement text to Gemini. Use sample or non-sensitive announcements only. A code from the project owner is required.</p>
                <label htmlFor="live-access">Live AI access code</label>
                <input id="live-access" type="password" autoComplete="off" value={accessCode} disabled={isLoading} onChange={(e) => setAccessCode(e.target.value)} />
              </>
            )}
          </div>
          {mode === "live" && <AnnouncementInput
            value={announcementText}
            onChange={setAnnouncementText}
            disabled={isLoading}
          />}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading}
            aria-label="Analyse announcement"
          >
            {isLoading ? "Analysing…" : "Analyse announcement"}
          </button>
        </section>

        <section className={styles.section} aria-label="Analysis results">
          <h2>Results</h2>
          {/* While loading, show only the loading indicator (results hidden). */}
          {isLoading && <LoadingState />}
          {/* On error (and not loading), show the retryable error state.
              "Try Again" reuses the existing submit controller, which
              re-validates and clears the error on a valid attempt. */}
          {!isLoading && error && (
            <ErrorState message={error} onRetry={handleSubmit} />
          )}
          {/* Results are hidden while loading or when an error is showing. */}
          {!isLoading && !error && result && (
            <>
              {/* PersonalizedDecisionSummary is always first (FR-15). */}
              <p role="status">{resultMode === "demo" ? "Sample extraction · actual relevance and checklist calculation" : "Live Gemini extraction"}</p>
              <PersonalizedDecisionSummary relevance={result.relevance} />
              <WhatChangedSection
                summary={result.analysis.summary}
                whatChanged={result.analysis.what_changed}
              />
              <DeadlineSection
                deadlines={result.analysis.deadlines}
                showAsObligations={
                  result.relevance.relevance_status === "RELEVANT"
                }
              />
              {result.relevance.relevance_status === "RELEVANT" && (
                <>
                  <PriorityDisplay
                    priority={result.analysis.priority}
                    priorityReason={result.analysis.priority_reason}
                  />
                  <Checklist items={checklist} onToggle={toggleItem} />
                </>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default Home;
