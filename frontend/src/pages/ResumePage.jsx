import { useEffect, useState } from "react";
import { deleteResume, getResumeDetail, getResumes, uploadResume } from "../services/resumeService";

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString();
}

function ResumePage() {
  const [resumes, setResumes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Detail modal state
  const [selectedResume, setSelectedResume] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  async function loadResumes() {
    setIsLoading(true);
    setError("");
    try {
      const data = await getResumes();
      setResumes(data);
    } catch (err) {
      setError("Could not load resumes. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadResumes();
  }, []);

  function handleFileChange(event) {
    const file = event.target.files[0];
    setUploadError("");
    setSuccess("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    // Client-side validation for user experience (backend still validates).
    const allowedExtensions = [".pdf", ".docx"];
    const fileName = file.name.toLowerCase();
    const hasAllowedExtension = allowedExtensions.some((ext) => fileName.endsWith(ext));

    if (!hasAllowedExtension) {
      setUploadError("Only PDF and DOCX files are allowed.");
      setSelectedFile(null);
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadError("File size must be 5 MB or less.");
      setSelectedFile(null);
      return;
    }

    if (file.size === 0) {
      setUploadError("The selected file is empty.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  async function handleUpload(event) {
    event.preventDefault();
    setUploadError("");
    setSuccess("");

    if (!selectedFile) {
      setUploadError("Please select a PDF or DOCX file to upload.");
      return;
    }

    if (isUploading) return; // Prevent duplicate submission

    setIsUploading(true);
    try {
      await uploadResume(selectedFile);
      setSuccess("Resume uploaded successfully.");
      setSelectedFile(null);
      // Reset the file input
      event.target.reset();
      await loadResumes();
    } catch (err) {
      if (err && err.error) {
        setUploadError(err.error);
      } else {
        setUploadError("Upload failed. Please try again.");
      }
    } finally {
      setIsUploading(false);
    }
  }

  async function handleViewDetails(resumeId) {
    setIsLoadingDetail(true);
    setError("");
    try {
      const data = await getResumeDetail(resumeId);
      setSelectedResume(data);
    } catch (err) {
      setError("Could not load resume details.");
    } finally {
      setIsLoadingDetail(false);
    }
  }

  async function handleDelete(resumeId) {
    const confirmed = window.confirm("Are you sure you want to delete this resume?");
    if (!confirmed) return;

    setError("");
    setSuccess("");
    try {
      await deleteResume(resumeId);
      setSuccess("Resume deleted successfully.");
      if (selectedResume && selectedResume.id === resumeId) {
        setSelectedResume(null);
      }
      await loadResumes();
    } catch (err) {
      setError("Could not delete the resume. Please try again.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-sm font-medium text-emerald-700">Resume Management</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">My Resumes</h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Upload and manage your resumes. Supported formats: PDF and DOCX (max 5 MB).
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>
      )}

      {/* Upload section */}
      <div className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Upload a Resume</h2>
        <p className="mt-1 text-sm text-slate-600">Supported formats: PDF, DOCX. Maximum size: 5 MB.</p>

        <form className="mt-4 space-y-4" onSubmit={handleUpload}>
          <div>
            <label htmlFor="resume-file" className="block text-sm font-medium text-slate-700">
              Choose file
            </label>
            <input
              id="resume-file"
              name="file"
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-4 file:rounded-md file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-emerald-700 hover:file:bg-emerald-100"
            />
            {selectedFile && (
              <p className="mt-2 text-sm text-slate-600">
                Selected: <span className="font-medium">{selectedFile.name}</span> ({formatFileSize(selectedFile.size)})
              </p>
            )}
          </div>

          {uploadError && (
            <p className="text-sm text-red-600">{uploadError}</p>
          )}

          <button
            type="submit"
            disabled={isUploading}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {isUploading ? "Uploading..." : "Upload Resume"}
          </button>
        </form>
      </div>

      {/* Resume list */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Uploaded Resumes</h2>

        {isLoading ? (
          <p className="mt-4 text-sm text-slate-600">Loading resumes...</p>
        ) : resumes.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="text-base font-medium text-slate-800">No resumes uploaded yet</p>
            <p className="mt-2 text-sm text-slate-600">Upload your first resume to get started.</p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {resumes.map((resume) => (
              <div key={resume.id} className="flex flex-col gap-4 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">{resume.title}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {resume.file_type.toUpperCase()} • {formatFileSize(resume.file_size)} • {formatDate(resume.created_at)} • {resume.status}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleViewDetails(resume.id)}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(resume.id)}
                    className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail modal */}
      {(selectedResume || isLoadingDetail) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-lg">
            {isLoadingDetail ? (
              <p className="text-slate-600">Loading details...</p>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">{selectedResume.title}</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {selectedResume.file_type.toUpperCase()} • {formatFileSize(selectedResume.file_size)} • {formatDate(selectedResume.created_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedResume(null)}
                    className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>

                <div className="mt-6">
                  <h3 className="text-sm font-semibold text-slate-900">Extracted Text</h3>
                  <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                    {selectedResume.extracted_text || "No text was extracted from this resume."}
                  </pre>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ResumePage;
