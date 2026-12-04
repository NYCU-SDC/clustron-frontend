import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { toast } from "sonner";
import BitstreamUploadForm from "./BitstreamUploadForm";
import { uploadFile } from "@/lib/request/files";

vi.mock("@/lib/request/files", () => ({ uploadFile: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const bit = (name: string, content = "0101") =>
  new File([content], name, { type: "application/octet-stream" });

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <BitstreamUploadForm />
    </QueryClientProvider>,
  );
  // applyAccept: false so the test can also hand non-.bit files to the input.
  const user = userEvent.setup({ applyAccept: false });
  const input = document.getElementById(
    "bitstream-file-input",
  ) as HTMLInputElement;
  return { user, input };
}

const uploadButton = () =>
  screen.getByRole("button", { name: "bitstreamUploadForm.upload" });
const clearButton = () =>
  screen.getByRole("button", { name: "bitstreamUploadForm.clear" });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("BitstreamUploadForm", () => {
  it("starts empty with Upload and Clear disabled", () => {
    renderForm();
    expect(
      screen.getByText("bitstreamUploadForm.noFileSelected"),
    ).toBeInTheDocument();
    expect(uploadButton()).toBeDisabled();
    expect(clearButton()).toBeDisabled();
  });

  it("lists selected .bit files and rejects other extensions", async () => {
    const { user, input } = renderForm();

    await user.upload(input, [bit("a.bit"), bit("b.BIT"), bit("c.txt")]);

    expect(screen.getByText("a.bit")).toBeInTheDocument();
    expect(screen.getByText("b.BIT")).toBeInTheDocument();
    expect(screen.queryByText("c.txt")).not.toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(uploadButton()).toBeEnabled();
  });

  it("does not add the same file twice", async () => {
    const { user, input } = renderForm();
    const file = bit("a.bit");

    await user.upload(input, [file]);
    await user.upload(input, [file]);

    expect(screen.getAllByText("a.bit")).toHaveLength(2); // summary box + list row
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("Clear removes all selected files", async () => {
    const { user, input } = renderForm();

    await user.upload(input, [bit("a.bit"), bit("b.bit")]);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    await user.click(clearButton());

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(
      screen.getByText("bitstreamUploadForm.noFileSelected"),
    ).toBeInTheDocument();
  });

  it("removes a single file with its remove button", async () => {
    const { user, input } = renderForm();

    await user.upload(input, [bit("a.bit"), bit("b.bit")]);
    // mocked t() returns the key, so both remove buttons share one name; the
    // first one belongs to a.bit.
    const [removeA] = screen.getAllByRole("button", {
      name: "bitstreamUploadForm.removeFile",
    });
    await user.click(removeA);

    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getAllByText("b.bit")).toHaveLength(2); // summary box + list row
    expect(screen.queryByText("a.bit")).not.toBeInTheDocument();
  });

  it("uploads every file, toasts, and clears the list on success", async () => {
    vi.mocked(uploadFile).mockImplementation(async (f: File) => ({
      id: "id",
      filename: f.name,
      size: f.size,
    }));
    const { user, input } = renderForm();
    const files = [bit("a.bit"), bit("b.bit")];

    await user.upload(input, files);
    await user.click(uploadButton());

    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(uploadFile).toHaveBeenCalledTimes(2);
    expect(vi.mocked(uploadFile).mock.calls.map(([f]) => f)).toEqual(files);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("keeps only the failed files after a partial failure", async () => {
    vi.mocked(uploadFile).mockImplementation(async (f: File) => {
      if (f.name === "bad.bit") throw new Error("boom");
      return { id: "id", filename: f.name, size: f.size };
    });
    const { user, input } = renderForm();

    await user.upload(input, [bit("good.bit"), bit("bad.bit")]);
    await user.click(uploadButton());

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.queryByText("good.bit")).not.toBeInTheDocument();
  });
});
