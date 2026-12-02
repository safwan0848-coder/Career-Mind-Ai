import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import ResumePage from "../pages/ResumePage";

const mockGetResumes = vi.fn();
const mockUploadResume = vi.fn();
const mockGetResumeDetail = vi.fn();
const mockDeleteResume = vi.fn();

vi.mock("../services/resumeService", () => ({
  getResumes: (...args) => mockGetResumes(...args),
  uploadResume: (...args) => mockUploadResume(...args),
  getResumeDetail: (...args) => mockGetResumeDetail(...args),
  deleteResume: (...args) => mockDeleteResume(...args),
}));

function makeFile(name, size, type = "application/pdf") {
  const file = new File(["a".repeat(size)], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("ResumePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("renders resume page", async () => {
    mockGetResumes.mockResolvedValue([]);
    render(<ResumePage />);
    expect(screen.getByText("My Resumes")).toBeInTheDocument();
    expect(await screen.findByText("No resumes uploaded yet")).toBeInTheDocument();
  });

  test("shows empty state", async () => {
    mockGetResumes.mockResolvedValue([]);
    render(<ResumePage />);
    expect(await screen.findByText("No resumes uploaded yet")).toBeInTheDocument();
  });

  test("renders resume list", async () => {
    mockGetResumes.mockResolvedValue([
      { id: 1, title: "myresume.pdf", file_type: "pdf", file_size: 1024, status: "processed", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
    ]);
    render(<ResumePage />);
    expect(await screen.findByText("myresume.pdf")).toBeInTheDocument();
  });

  test("selects a valid file", async () => {
    mockGetResumes.mockResolvedValue([]);
    render(<ResumePage />);
    const input = screen.getByLabelText(/choose file/i);
    const file = makeFile("resume.pdf", 1000);
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText(/Selected:/)).toBeInTheDocument();
  });

  test("shows error for unsupported file type", async () => {
    mockGetResumes.mockResolvedValue([]);
    render(<ResumePage />);
    const input = screen.getByLabelText(/choose file/i);
    const file = makeFile("resume.txt", 1000, "text/plain");
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText("Only PDF and DOCX files are allowed.")).toBeInTheDocument();
  });

  test("shows error for oversized file", async () => {
    mockGetResumes.mockResolvedValue([]);
    render(<ResumePage />);
    const input = screen.getByLabelText(/choose file/i);
    const file = makeFile("resume.pdf", 6 * 1024 * 1024);
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText("File size must be 5 MB or less.")).toBeInTheDocument();
  });

  test("uploads successfully", async () => {
    mockGetResumes.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { id: 1, title: "resume.pdf", file_type: "pdf", file_size: 1000, status: "processed", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
    ]);
    mockUploadResume.mockResolvedValue({ message: "ok" });

    render(<ResumePage />);
    await screen.findByText("No resumes uploaded yet");

    const input = screen.getByLabelText(/choose file/i);
    const file = makeFile("resume.pdf", 1000);
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload Resume" }));

    await waitFor(() => {
      expect(mockUploadResume).toHaveBeenCalled();
    });
    expect(await screen.findByText("Resume uploaded successfully.")).toBeInTheDocument();
  });

  test("shows upload failure", async () => {
    mockGetResumes.mockResolvedValue([]);
    mockUploadResume.mockRejectedValue({ error: "Bad file" });

    render(<ResumePage />);
    await screen.findByText("No resumes uploaded yet");

    const input = screen.getByLabelText(/choose file/i);
    fireEvent.change(input, { target: { files: [makeFile("resume.pdf", 1000)] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload Resume" }));

    expect(await screen.findByText("Bad file")).toBeInTheDocument();
  });

  test("confirms before delete and deletes successfully", async () => {
    mockGetResumes.mockResolvedValueOnce([
      { id: 1, title: "resume.pdf", file_type: "pdf", file_size: 1000, status: "processed", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
    ]).mockResolvedValueOnce([]);
    mockDeleteResume.mockResolvedValue({ message: "deleted" });
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<ResumePage />);
    expect(await screen.findByText("resume.pdf")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockDeleteResume).toHaveBeenCalledWith(1);
    });
    expect(await screen.findByText("Resume deleted successfully.")).toBeInTheDocument();
  });

  test("shows API error when loading fails", async () => {
    mockGetResumes.mockRejectedValue(new Error("fail"));
    render(<ResumePage />);
    expect(await screen.findByText("Could not load resumes. Please try again.")).toBeInTheDocument();
  });
});
