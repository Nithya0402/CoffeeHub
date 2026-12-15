import os, glob

for f in ["filter coffee.mp4", "main vedio.mp4", "background-video.mp4"]:
    if not os.path.exists(f):
        print(f, "MISSING")
        continue
    data = open(f, "rb").read()
    text = data.decode("latin1")
    print(f, "bytes", len(data), "soun", text.count("soun"), "mp4a", text.count("mp4a"), "avc1", text.count("avc1"), "InShot", text.lower().count("inshot"))
