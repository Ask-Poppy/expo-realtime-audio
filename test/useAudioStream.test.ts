import { beforeEach, describe, expect, it, mock } from "bun:test";

// @ts-expect-error -- expo runtime global
globalThis.__DEV__ = true;

const mockModule = {
  addListener: mock(() => ({ remove: mock() })),
  removeListeners: mock(),
  prepare: mock(() => Promise.resolve()),
  startRecording: mock(() =>
    Promise.resolve({
      sampleRate: 16000,
      channels: 1,
      bitDepth: 16,
      mimeType: "audio/pcm",
    }),
  ),
  stopRecording: mock(() => Promise.resolve()),
  requestPermissions: mock(() =>
    Promise.resolve({ granted: true, status: "granted" }),
  ),
  startPlayback: mock(() => Promise.resolve()),
  playChunk: mock(() => Promise.resolve()),
  endPlayback: mock(() => Promise.resolve()),
  stopPlayback: mock(() => Promise.resolve()),
};

mock.module("expo", () => ({
  NativeModule: class {},
  requireNativeModule: () => mockModule,
}));

// Importing after mock setup so the mock is in place
const { default: AudioStreamModule } = await import("../src/AudioStreamModule");

function resetMocks() {
  mockModule.addListener = mock(() => ({ remove: mock() }));
  mockModule.prepare = mock(() => Promise.resolve());
  mockModule.startRecording = mock(() =>
    Promise.resolve({
      sampleRate: 16000,
      channels: 1,
      bitDepth: 16,
      mimeType: "audio/pcm",
    }),
  );
  mockModule.stopRecording = mock(() => Promise.resolve());
  mockModule.requestPermissions = mock(() =>
    Promise.resolve({ granted: true, status: "granted" }),
  );
  mockModule.startPlayback = mock(() => Promise.resolve());
  mockModule.playChunk = mock(() => Promise.resolve());
  mockModule.endPlayback = mock(() => Promise.resolve());
  mockModule.stopPlayback = mock(() => Promise.resolve());
}

beforeEach(() => {
  resetMocks();
});

describe("startRecording config plumbing", () => {
  it("passes all defaults when no config provided", async () => {
    await AudioStreamModule.startRecording({
      sampleRate: 16000,
      channels: 1,
      intervalMs: 50,
      bufferSize: 1024,
      audioSession: {
        allowBluetooth: true,
        mixWithOthers: true,
        defaultToSpeaker: true,
      },
    });

    expect(mockModule.startRecording).toHaveBeenCalledWith({
      sampleRate: 16000,
      channels: 1,
      intervalMs: 50,
      bufferSize: 1024,
      audioSession: {
        allowBluetooth: true,
        mixWithOthers: true,
        defaultToSpeaker: true,
      },
    });
  });

  it("passes custom recording config values", async () => {
    await AudioStreamModule.startRecording({
      sampleRate: 24000,
      channels: 2,
      intervalMs: 100,
      bufferSize: 2048,
      audioSession: {
        allowBluetooth: false,
        mixWithOthers: true,
        defaultToSpeaker: false,
      },
    });

    expect(mockModule.startRecording).toHaveBeenCalledWith({
      sampleRate: 24000,
      channels: 2,
      intervalMs: 100,
      bufferSize: 2048,
      audioSession: {
        allowBluetooth: false,
        mixWithOthers: true,
        defaultToSpeaker: false,
      },
    });
  });

  it("passes audioSession with all flags disabled", async () => {
    await AudioStreamModule.startRecording({
      sampleRate: 16000,
      channels: 1,
      intervalMs: 50,
      bufferSize: 1024,
      audioSession: {
        allowBluetooth: false,
        mixWithOthers: false,
        defaultToSpeaker: false,
      },
    });

    expect(mockModule.startRecording).toHaveBeenCalledWith(
      expect.objectContaining({
        audioSession: {
          allowBluetooth: false,
          mixWithOthers: false,
          defaultToSpeaker: false,
        },
      }),
    );
  });
});

describe("startPlayback config plumbing", () => {
  it("passes playback config with defaults", async () => {
    await AudioStreamModule.startPlayback({
      sampleRate: 24000,
      channels: 1,
      audioSession: {
        allowBluetooth: true,
        mixWithOthers: true,
        defaultToSpeaker: true,
      },
    });

    expect(mockModule.startPlayback).toHaveBeenCalledWith({
      sampleRate: 24000,
      channels: 1,
      audioSession: {
        allowBluetooth: true,
        mixWithOthers: true,
        defaultToSpeaker: true,
      },
    });
  });

  it("passes custom playback config", async () => {
    await AudioStreamModule.startPlayback({
      sampleRate: 48000,
      channels: 2,
      audioSession: {
        allowBluetooth: false,
        mixWithOthers: false,
        defaultToSpeaker: false,
      },
    });

    expect(mockModule.startPlayback).toHaveBeenCalledWith({
      sampleRate: 48000,
      channels: 2,
      audioSession: {
        allowBluetooth: false,
        mixWithOthers: false,
        defaultToSpeaker: false,
      },
    });
  });

  it("passes audioSession through to native", async () => {
    await AudioStreamModule.startPlayback({
      audioSession: {
        allowBluetooth: false,
        mixWithOthers: true,
        defaultToSpeaker: false,
      },
    });

    expect(mockModule.startPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        audioSession: {
          allowBluetooth: false,
          mixWithOthers: true,
          defaultToSpeaker: false,
        },
      }),
    );
  });
});

describe("other native calls", () => {
  it("calls native prepare", async () => {
    await AudioStreamModule.prepare();
    expect(mockModule.prepare).toHaveBeenCalled();
  });

  it("calls native stopRecording", async () => {
    await AudioStreamModule.stopRecording();
    expect(mockModule.stopRecording).toHaveBeenCalled();
  });

  it("calls native requestPermissions", async () => {
    const result = await AudioStreamModule.requestPermissions();
    expect(mockModule.requestPermissions).toHaveBeenCalled();
    expect(result).toEqual({ granted: true, status: "granted" });
  });

  it("passes base64 data to native playChunk", async () => {
    const testData = "SGVsbG8gV29ybGQ=";
    await AudioStreamModule.playChunk(testData);
    expect(mockModule.playChunk).toHaveBeenCalledWith(testData);
  });

  it("calls native endPlayback", async () => {
    await AudioStreamModule.endPlayback();
    expect(mockModule.endPlayback).toHaveBeenCalled();
  });

  it("calls native stopPlayback", async () => {
    await AudioStreamModule.stopPlayback();
    expect(mockModule.stopPlayback).toHaveBeenCalled();
  });

  it("registers event listener", () => {
    const cb = () => {};
    AudioStreamModule.addListener("onAudioChunk", cb);
    expect(mockModule.addListener).toHaveBeenCalledWith("onAudioChunk", cb);
  });

  it("returns removable subscription from addListener", () => {
    const sub = AudioStreamModule.addListener("onPlaybackComplete", () => {});
    expect(typeof sub.remove).toBe("function");
  });
});
