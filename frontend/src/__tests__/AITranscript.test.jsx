import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import AITranscript from "../components/video/AITranscript";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key) => key }),
}));

const formatTime = (time) => `0:${String(time).padStart(2, "0")}`;

const renderTranscript = (captions, currentTime = 0) => {
  const onTranscriptClick = vi.fn();

  const result = render(
    <AITranscript
      captions={captions}
      currentTime={currentTime}
      activeCaptionRef={{ current: null }}
      containerRef={{ current: null }}
      onTranscriptClick={onTranscriptClick}
      formatTime={formatTime}
    />
  );

  return { ...result, onTranscriptClick };
};

afterEach(cleanup);

describe("AITranscript", () => {
  it("renders transcript text and timestamps", () => {
    renderTranscript([
      { start: 0, end: 10, text: "First sentence." },
      { start: 10, end: 20, text: "Second sentence." },
    ]);

    expect(screen.getByText("First sentence.")).toBeTruthy();
    expect(screen.getByText("Second sentence.")).toBeTruthy();
    expect(screen.getByText("0:10")).toBeTruthy();
  });

  it("renders transcript segments in timestamp order", () => {
    const { container } = renderTranscript([
      { start: 20, end: 30, text: "Third sentence." },
      { start: 0, end: 10, text: "First sentence." },
      { start: 10, end: 20, text: "Second sentence." },
    ]);

    const cues = container.querySelectorAll(".py-3");
    expect(Array.from(cues).map((cue) => cue.textContent)).toEqual([
      "0:00First sentence.",
      "0:10Second sentence.",
      "0:20Third sentence.",
    ]);
  });

  it("does not render segments with invalid timestamps", () => {
    renderTranscript([
      { start: 0, end: 10, text: "Valid sentence." },
      { start: NaN, end: 20, text: "Invalid start." },
      { start: 20, end: 20, text: "Invalid duration." },
      { start: -5, end: 5, text: "Negative start." },
      { start: null, end: 10, text: "Null segment." },
    ]);

    expect(screen.getByText("Valid sentence.")).toBeTruthy();
    expect(screen.queryByText("Invalid start.")).toBeNull();
    expect(screen.queryByText("Invalid duration.")).toBeNull();
    expect(screen.queryByText("Negative start.")).toBeNull();
    expect(screen.queryByText("Null segment.")).toBeNull();
  });

  it("highlights the currently playing cue", () => {
    const { container } = renderTranscript([
      { start: 0, end: 10, text: "First sentence." },
      { start: 10, end: 20, text: "Second sentence." },
    ], 12);

    const cues = container.querySelectorAll(".py-3");
    expect(cues[0].className).toContain("border-transparent");
    expect(cues[1].className).toContain("border-blue-500");
  });

  it("jumps to the clicked transcript timestamp", () => {
    const { onTranscriptClick } = renderTranscript([
      { start: 0, end: 10, text: "First sentence." },
      { start: 10, end: 20, text: "Second sentence." },
    ]);

    fireEvent.click(screen.getByText("Second sentence."));
    expect(onTranscriptClick).toHaveBeenCalledWith(10);
  });

  it("shows an unavailable message when there are no captions", () => {
    renderTranscript([]);
    expect(screen.getByText("learning.no_transcript")).toBeTruthy();
  });
});
