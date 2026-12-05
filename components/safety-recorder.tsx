"use client"

import { useEffect, useRef, useState } from "react"
import { Camera, Download, Square, Trash2 } from "lucide-react"

type RecordingState = "idle" | "starting" | "recording" | "processing" | "ready"

export function SafetyRecorder({ jobId }: { jobId: string }) {
  const [state, setState] = useState<RecordingState>("idle")
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null)
  const [extension, setExtension] = useState("webm")
  const [error, setError] = useState("")
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const mountedRef = useRef(true)
  const chunksRef = useRef<Blob[]>([])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (recorderRef.current?.state !== "inactive") recorderRef.current?.stop()
      streamRef.current?.getTracks().forEach(track => track.stop())
    }
  }, [])

  useEffect(() => () => { if (recordingUrl) URL.revokeObjectURL(recordingUrl) }, [recordingUrl])

  useEffect(() => {
    if (state !== "recording" && state !== "processing" && state !== "ready") return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = "" }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [state])

  async function startRecording() {
    setError("")
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Video recording is not available in this browser. Try a supported browser over HTTPS.")
      return
    }
    setState("starting")
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: true })
      if (!mountedRef.current) { stream.getTracks().forEach(track => track.stop()); return }
      streamRef.current = stream
      const recorder = new MediaRecorder(stream)
      recorderRef.current = recorder
      chunksRef.current = []
      recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data) }
      recorder.onerror = () => { if (mountedRef.current) setError("Recording was interrupted. Save any available video and try again.") }
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop())
        streamRef.current = null
        recorderRef.current = null
        if (!mountedRef.current) return
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" })
        chunksRef.current = []
        if (!blob.size) { setError("No video was captured. Please try again."); setState("idle"); return }
        setExtension(blob.type.includes("mp4") ? "mp4" : "webm")
        setRecordingUrl(URL.createObjectURL(blob))
        setState("ready")
      }
      recorder.start(1000)
      setState("recording")
    } catch (cause) {
      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      if (!mountedRef.current) return
      setState("idle")
      setError(cause instanceof DOMException && cause.name === "NotAllowedError" ? "Camera and microphone access was denied or blocked. Allow both permissions in your browser and try again." : "Could not start the camera and microphone. Check that they are available and try again.")
    }
  }

  function attachVideo(element: HTMLVideoElement | null) {
    videoRef.current = element
    if (element && streamRef.current) element.srcObject = streamRef.current
  }

  return <section className="safety-recorder" aria-labelledby="safety-recorder-title">
    <div className="safety-recorder-heading"><span className="safety-recorder-icon"><Camera size={20}/></span><div><h3 id="safety-recorder-title">Safety video</h3><p>Record a video if you need to document a safety concern.</p></div></div>
    <p className="safety-recorder-note">Your recording stays on this device. It is not sent to WorkSure or the other person. Download it before leaving this page; unsaved video will be lost.</p>
    <p className="safety-recorder-note">Consider local recording and consent laws. If you are in immediate danger, move to safety and contact local emergency services.</p>
    {state === "recording" && <div className="safety-video-wrap"><video ref={attachVideo} autoPlay muted playsInline aria-label="Live camera preview"/><span className="safety-recording-indicator" role="status">Recording video and audio</span></div>}
    {state === "ready" && recordingUrl && <video className="safety-video-preview" src={recordingUrl} controls playsInline aria-label="Recorded safety video"/>}
    {error && <p className="safety-recorder-error" role="alert">{error}</p>}
    <div className="safety-recorder-actions">
      {state === "idle" && <button type="button" className="btn btn-primary" onClick={() => void startRecording()}><Camera/> Start recording</button>}
      {state === "starting" && <span role="status">Waiting for camera and microphone permission…</span>}
      {state === "recording" && <button type="button" className="btn btn-danger-soft" onClick={() => { setState("processing"); recorderRef.current?.stop() }}><Square/> Stop recording</button>}
      {state === "processing" && <span role="status">Preparing your recording…</span>}
      {state === "ready" && recordingUrl && <><a className="btn btn-primary" href={recordingUrl} download={`worksure-safety-${jobId}.${extension}`}><Download/> Download video</a><button type="button" className="btn btn-outline" onClick={() => { setRecordingUrl(null); setState("idle") }}><Trash2/> Discard</button></>}
    </div>
  </section>
}
