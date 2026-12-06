"""Convert the recorded preview to portable H.264/AAC MP4. Requires PyAV."""
import sys
import av

source = av.open(sys.argv[1])
output = av.open(sys.argv[2], mode="w", options={"movflags": "+faststart"})
video = output.add_stream("libx264", rate=24)
video.width, video.height = 1280, 720
video.pix_fmt = "yuv420p"
video.options = {"crf": "21", "preset": "fast", "profile": "main"}
audio = output.add_stream("aac", rate=48000)
audio.layout = "stereo"
audio.bit_rate = 128000
resampler = av.AudioResampler(format="fltp", layout="stereo", rate=48000)
frames = samples = 0
for packet in source.demux():
    for frame in packet.decode():
        if isinstance(frame, av.VideoFrame):
            # Preserve timestamps from the recording, including any dropped frames.
            for encoded in video.encode(frame):
                output.mux(encoded)
            frames += 1
        elif isinstance(frame, av.AudioFrame):
            for converted in resampler.resample(frame):
                for encoded in audio.encode(converted):
                    output.mux(encoded)
                samples += converted.samples
for converted in resampler.resample(None):
    for encoded in audio.encode(converted):
        output.mux(encoded)
for stream in [video, audio]:
    for encoded in stream.encode(None):
        output.mux(encoded)
output.close()
source.close()
print(f"MP4 exported: {frames} video frames, {samples} audio samples")

# Supply a seekable WebM fallback for browsers without proprietary codecs.
from pathlib import Path
with av.open(sys.argv[1]) as source, av.open(str(Path(sys.argv[2]).with_suffix(".webm")), "w") as fallback:
    mapping = {stream.index: fallback.add_stream_from_template(stream) for stream in source.streams}
    for packet in source.demux():
        if packet.dts is None:
            continue
        packet.stream = mapping[packet.stream.index]
        fallback.mux(packet)
print("Seekable WebM fallback exported")
