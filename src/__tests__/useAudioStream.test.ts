import { beforeEach, describe, expect, it, mock } from "bun:test";
import { act, renderHook } from "@testing-library/react";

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

const { useAudioStream } = await import("../index");
const AudioStreamModule = (await import("../AudioStreamModule")).default;

beforeEach(() => {
  mock.restore();
  // Re-mock after restore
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
});

describe("useAudioStream", () => {
  describe("startRecording config plumbing", () => {
    it("passes all defaults when no config provided", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording({}, () => {});
      });

      expect(AudioStreamModule.startRecording).toHaveBeenCalledWith({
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

    it("passes custom recording config", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording(
          {
            sampleRate: 24000,
            channels: 2,
            intervalMs: 100,
            bufferSize: 2048,
          },
          () => {},
        );
      });

      expect(AudioStreamModule.startRecording).toHaveBeenCalledWith({
        sampleRate: 24000,
        channels: 2,
        intervalMs: 100,
        bufferSize: 2048,
        audioSession: {
          allowBluetooth: true,
          mixWithOthers: true,
          defaultToSpeaker: true,
        },
      });
    });

    it("passes custom audioSession config for recording", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording(
          {
            audioSession: {
              allowBluetooth: false,
              mixWithOthers: false,
              defaultToSpeaker: false,
            },
          },
          () => {},
        );
      });

      expect(AudioStreamModule.startRecording).toHaveBeenCalledWith(
        expect.objectContaining({
          audioSession: {
            allowBluetooth: false,
            mixWithOthers: false,
            defaultToSpeaker: false,
          },
        }),
      );
    });

    it("defaults individual audioSession fields", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording(
          {
            audioSession: {
              allowBluetooth: false,
            },
          },
          () => {},
        );
      });

      expect(AudioStreamModule.startRecording).toHaveBeenCalledWith(
        expect.objectContaining({
          audioSession: {
            allowBluetooth: false,
            mixWithOthers: true,
            defaultToSpeaker: true,
          },
        }),
      );
    });
  });

  describe("startPlayback config plumbing", () => {
    it("passes all defaults when no config provided", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startPlayback();
      });

      expect(AudioStreamModule.startPlayback).toHaveBeenCalledWith({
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
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startPlayback({
          sampleRate: 48000,
          channels: 2,
        });
      });

      expect(AudioStreamModule.startPlayback).toHaveBeenCalledWith({
        sampleRate: 48000,
        channels: 2,
        audioSession: {
          allowBluetooth: true,
          mixWithOthers: true,
          defaultToSpeaker: true,
        },
      });
    });

    it("passes custom audioSession config for playback", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startPlayback({
          audioSession: {
            allowBluetooth: false,
            mixWithOthers: false,
            defaultToSpeaker: false,
          },
        });
      });

      expect(AudioStreamModule.startPlayback).toHaveBeenCalledWith(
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

  describe("state management", () => {
    it("starts with isRecording false", () => {
      const { result } = renderHook(() => useAudioStream());
      expect(result.current.isRecording).toBe(false);
    });

    it("starts with isPlaying false", () => {
      const { result } = renderHook(() => useAudioStream());
      expect(result.current.isPlaying).toBe(false);
    });

    it("sets isRecording true after startRecording", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording({}, () => {});
      });

      expect(result.current.isRecording).toBe(true);
    });

    it("sets isRecording false after stopRecording", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording({}, () => {});
      });
      await act(async () => {
        await result.current.stopRecording();
      });

      expect(result.current.isRecording).toBe(false);
    });

    it("sets isPlaying true after startPlayback", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startPlayback();
      });

      expect(result.current.isPlaying).toBe(true);
    });

    it("sets isPlaying false after stopPlayback", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startPlayback();
      });
      await act(async () => {
        await result.current.stopPlayback();
      });

      expect(result.current.isPlaying).toBe(false);
    });
  });

  describe("permissions", () => {
    it("calls prepare after permissions granted", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.requestPermissions();
      });

      expect(AudioStreamModule.requestPermissions).toHaveBeenCalled();
      expect(AudioStreamModule.prepare).toHaveBeenCalled();
    });

    it("does not call prepare if permissions denied", async () => {
      mockModule.requestPermissions = mock(() =>
        Promise.resolve({ granted: false, status: "denied" }),
      );

      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.requestPermissions();
      });

      expect(AudioStreamModule.requestPermissions).toHaveBeenCalled();
      expect(AudioStreamModule.prepare).not.toHaveBeenCalled();
    });
  });

  describe("event subscriptions", () => {
    it("subscribes to audio chunks on startRecording", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording({}, () => {});
      });

      expect(AudioStreamModule.addListener).toHaveBeenCalledWith(
        "onAudioChunk",
        expect.any(Function),
      );
    });

    it("removes audio chunk subscription on stopRecording", async () => {
      const removeMock = mock();
      mockModule.addListener = mock(() => ({ remove: removeMock }));

      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startRecording({}, () => {});
      });
      await act(async () => {
        await result.current.stopRecording();
      });

      expect(removeMock).toHaveBeenCalled();
    });

    it("subscribes to playback complete on startPlayback", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.startPlayback();
      });

      expect(AudioStreamModule.addListener).toHaveBeenCalledWith(
        "onPlaybackComplete",
        expect.any(Function),
      );
    });
  });

  describe("playback operations", () => {
    it("passes base64 data to native playChunk", async () => {
      const { result } = renderHook(() => useAudioStream());
      const testData = "SGVsbG8gV29ybGQ=";

      await act(async () => {
        await result.current.playChunk(testData);
      });

      expect(AudioStreamModule.playChunk).toHaveBeenCalledWith(testData);
    });

    it("calls native endPlayback", async () => {
      const { result } = renderHook(() => useAudioStream());

      await act(async () => {
        await result.current.endPlayback();
      });

      expect(AudioStreamModule.endPlayback).toHaveBeenCalled();
    });
  });
});
