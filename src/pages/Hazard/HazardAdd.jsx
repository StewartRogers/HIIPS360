import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useHazards } from "../../context/HazardContext";
import { useJobs } from "../../context/JobContext";
import { shrinkImage } from "../../data/store";
import { CameraPlusIcon, CloseIcon } from "./HazardIcons";
import { suggestHazard } from "./suggestHazard";
import "./Hazard.css";

const SendIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
            d="M4 12 20 4l-4 16-4.5-6.5L4 12ZM11.5 13.5 20 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const InfoIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="7.75" r="1.25" fill="currentColor" />
    </svg>
);

const WarningIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.25" r="1.25" fill="currentColor" />
    </svg>
);

const NO_HAZARD = "no hazard identified"; // the AI's answer when it finds nothing

// Page 2: add a photo, a description, or both, ask the AI for a suggested hazard, then Accept.
// If it is the same as a hazard already on the job, Accept adds to that hazard instead of creating one.
// The button and the suggestion box have three phases: waiting for input, getting a suggestion, suggestion ready.
export default function HazardAdd() {
    const { hazards, addHazard, addPhotos, updateHazard } = useHazards();
    const { isFinished } = useJobs();
    const navigate = useNavigate();
    const [prompt, setPrompt] = useState("");
    const [photoFile, setPhotoFile] = useState(null); // sent to the AI
    const [photo, setPhoto] = useState(null); // preview URL, also saved with the hazard
    const [suggestion, setSuggestion] = useState(""); // editable once the AI has answered
    const [description, setDescription] = useState(""); // the AI's write-up, editable; becomes the new hazard's comment
    const [suggested, setSuggested] = useState(false); // true once there is a suggestion to show
    const [matchId, setMatchId] = useState(null); // the existing hazard the AI says this is the same as
    const [noHazard, setNoHazard] = useState(false); // the AI found nothing, so there is no name to accept
    const [suggesting, setSuggesting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const match = hazards.find((h) => h.id === matchId) ?? null;
    const hasInput = Boolean(prompt.trim() || photoFile);
    const canSend = hasInput && !suggesting;
    const phase = suggesting ? "loading" : error ? "error" : suggested ? "ready" : "idle";

    const resetSuggestion = () => {
        setSuggestion("");
        setDescription("");
        setSuggested(false);
        setMatchId(null);
        setNoHazard(false);
    };

    const handlePhoto = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (photo) URL.revokeObjectURL(photo);
            setPhotoFile(file);
            setPhoto(URL.createObjectURL(file));
            resetSuggestion(); // the old suggestion no longer matches the input
            setError("");
        }
        e.target.value = ""; // lets the same file be picked again
    };

    const handlePrompt = (e) => {
        setPrompt(e.target.value);
        resetSuggestion();
        setError("");
    };

    const handleSend = async () => {
        if (!canSend) return;
        setSuggesting(true);
        setError("");
        resetSuggestion();
        try {
            // Phone photos are 3 to 5 MB; Vercel refuses requests over 4.5 MB, and a smaller JPEG is plenty for Gemini
            const small = photoFile && ((await shrinkImage(photoFile).catch(() => null)) ?? photoFile);
            const answer = await suggestHazard({ text: prompt.trim(), photoFile: small, hazards });
            const none = answer.suggestion.trim().toLowerCase() === NO_HAZARD;
            setNoHazard(none);
            setSuggestion(none ? "" : answer.suggestion);
            setDescription(answer.description);
            setMatchId(none ? null : answer.matchId);
            setSuggested(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setSuggesting(false);
        }
    };

    const handleClear = () => {
        if (photo) URL.revokeObjectURL(photo);
        setPrompt("");
        setPhotoFile(null);
        setPhoto(null);
        resetSuggestion();
        setError("");
    };

    const handleClose = () => {
        handleClear();
        navigate("/hazard");
    };

    const handleAccept = async (e) => {
        e.preventDefault();
        const name = suggestion.trim();
        if (!name || saving) return;
        const note = prompt.trim();
        if (match) {
            // B-25: a photo is evidence, so a Not applicable hazard becomes applicable again (the detail page
            // says so and offers Undo). A note alone leaves its status as it was.
            const reapplied = Boolean(photo && match.notApplicable);
            const changes = {};
            if (note) changes.comment = match.comment ? `${match.comment}\n${note}` : note;
            if (reapplied) changes.notApplicable = false;
            if (Object.keys(changes).length) updateHazard(match.id, changes);
            if (photo) addPhotos(match.id, [photo]);
            navigate(`/hazard/${match.id}`, reapplied ? { state: { reapplied: true } } : undefined);
            return;
        }
        setSaving(true);
        const comment = [note, description.trim()].filter(Boolean).join("\n\n");
        const id = await addHazard({ name, photo, comment });
        setSaving(false);
        if (id) navigate(`/hazard/${id}`); // if not, the save error shows and the form keeps its input
    };

    // A finished inspection is read-only (FEAT-7): nothing can be logged, so back to its list
    if (isFinished) return <Navigate to="/hazard" replace />;

    return (
        <form className="ha-page" onSubmit={handleAccept}>
            <div className="ha-top">
                <h1 className="ha-title">Log hazard</h1>
                <button type="button" className="ha-close" aria-label="Close" onClick={handleClose}>
                    <CloseIcon />
                </button>
            </div>

            <section className="ha-field" aria-labelledby="ha-photo-label">
                <h2 className="ha-label" id="ha-photo-label">
                    Photo (optional)
                </h2>
                <label className="ha-drop">
                    {photo ? (
                        <>
                            <img src={photo} alt="Selected hazard" />
                            <span className="ha-change">Change</span>
                        </>
                    ) : (
                        <>
                            <CameraPlusIcon />
                            <span className="ha-drop-title">Take or upload a photo</span>
                            <span className="ha-drop-note">JPEG, PNG or WebP, up to 10 MB</span>
                        </>
                    )}
                    <input
                        className="hz-visually-hidden"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label="Add a photo"
                        disabled={suggesting}
                        onChange={handlePhoto}
                    />
                </label>
            </section>

            <section className="ha-field" aria-labelledby="ha-describe-label">
                <h2 className="ha-label" id="ha-describe-label">
                    Describe it
                </h2>
                <textarea
                    className="ha-input"
                    rows={2}
                    placeholder="e.g. Ladder at a steep angle, not tied off"
                    aria-labelledby="ha-describe-label"
                    maxLength={500}
                    value={prompt}
                    disabled={suggesting}
                    onChange={handlePrompt}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault(); // Enter asks for a suggestion, it doesn't accept
                            handleSend();
                        }
                    }}
                />
            </section>

            <button
                type="button"
                className={`ha-send ha-send--${phase}`}
                disabled={!canSend}
                aria-busy={suggesting}
                onClick={handleSend}
            >
                <SendIcon />
                {suggesting ? "Getting suggestion…" : "Get suggestion"}
            </button>

            <section className={`ha-suggest ha-suggest--${phase}`} aria-labelledby="ha-suggest-label" aria-live="polite">
                <h2 className="ha-suggest-heading" id="ha-suggest-label">
                    <span className="ha-suggest-icon">{phase === "error" ? <WarningIcon /> : <InfoIcon />}</span>
                    {phase === "error" ? "No suggestion this time" : phase !== "ready" ? "Suggested hazard" : match ? "Similar hazard found" : noHazard ? "No hazard identified" : "Suggested hazard"}
                </h2>

                {phase === "idle" && (
                    <p className="ha-suggest-text">
                        Add a photo or a description, then tap Get suggestion. It is only a suggestion: you can edit it
                        or ignore it.
                    </p>
                )}

                {phase === "loading" && (
                    <>
                        <p className="ha-suggest-status">
                            <span className="ha-dots" aria-hidden="true">
                                <span />
                                <span />
                                <span />
                            </span>
                            Getting a suggestion…
                        </p>
                        <p className="ha-suggest-text">Usually a few seconds.</p>
                    </>
                )}

                {/* Stewart's demo feedback: the way out sits with the match it rejects, not next to the main button */}
                {phase === "ready" && match && (
                    <>
                        <p className="ha-suggest-text">
                            Similar to <strong>{match.name}</strong>, already on this job. Add to this hazard puts your
                            photo and description on it.
                        </p>
                        <button type="button" className="ha-retry" onClick={() => setMatchId(null)}>
                            Create a new hazard instead
                        </button>
                    </>
                )}

                {phase === "ready" && !match && (
                    <>
                        <label className="ha-suggest-label" htmlFor="ha-name">
                            Hazard name
                        </label>
                        <textarea
                            id="ha-name"
                            className="ha-suggest-input"
                            rows={2}
                            placeholder={noHazard ? "Type a hazard name" : undefined}
                            maxLength={200}
                            value={suggestion}
                            onChange={(e) => setSuggestion(e.target.value)}
                        />
                        <p className="ha-suggest-text">
                            {noHazard
                                ? "The AI didn't find a hazard. Type a name if you still want to log one."
                                : "Edit the name if needed, then Accept."}
                        </p>
                        <label className="ha-suggest-label" htmlFor="ha-description">
                            Description
                        </label>
                        <textarea
                            id="ha-description"
                            className="ha-suggest-input ha-suggest-description"
                            rows={7}
                            maxLength={4000}
                            placeholder="Add a description (optional)"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                        <p className="ha-suggest-text">
                            Saved as the hazard's comment. Check it against what you see: it's only a suggestion.
                        </p>
                    </>
                )}

                {phase === "error" && (
                    <>
                        <p className="ha-suggest-text" role="alert">
                            {error}
                        </p>
                        <button type="button" className="ha-retry" disabled={!canSend} onClick={handleSend}>
                            Try again
                        </button>
                    </>
                )}
            </section>

            <div className="ha-actions">
                <button type="submit" className="btn btn-orange" disabled={!suggestion.trim() || suggesting || saving}>
                    {saving ? "Saving…" : match ? "Add to this hazard" : "Accept"}
                </button>
                <button type="button" className="btn ha-clear" onClick={handleClear} disabled={suggesting}>
                    Clear
                </button>
            </div>
        </form>
    );
}
