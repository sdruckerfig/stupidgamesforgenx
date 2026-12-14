"""Re-record one arcade intro with ElevenLabs. The default is a free script preview."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parent
voices = {'Daniel': 'onwK4e9ZLuTAKqWW03F9', 'Lily': 'pFZP5JQG7iQjIQuC4Bku'}


def master(source, dest):
    """Two passes keep the announcers at a similar level without clipping."""
    command = ['ffmpeg', '-nostdin', '-hide_banner', '-i', str(source)]
    target = 'loudnorm=I=-19:TP=-2:LRA=9'
    stats = subprocess.run(command + ['-af', target + ':print_format=json', '-f', 'null', '-'],
                           capture_output=True, check=True, text=True).stderr
    levels = json.loads(stats[stats.rindex('{'):stats.rindex('}') + 1])
    settings = (f"{target}:measured_I={levels['input_i']}:measured_TP={levels['input_tp']}"
                f":measured_LRA={levels['input_lra']}:measured_thresh={levels['input_thresh']}"
                f":offset={levels['target_offset']}:linear=true")
    subprocess.run(command + ['-loglevel', 'error', '-af', settings, '-map_metadata', '-1',
                              '-ar', '44100', '-ac', '1', '-b:a', '128k', str(dest)], check=True)


def main():
    scripts = json.loads((root / 'intros.json').read_text())
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('intro', choices=scripts)
    parser.add_argument('--record', action='store_true', help='Spend credits and replace this MP3')
    args = parser.parse_args()
    script = scripts[args.intro]
    voice = voices[script['voice']]
    print(script['voice'], script['text'])
    if not args.record:
        return
    key = os.environ.get('ELEVENLABS_API_KEY')
    if not key or not shutil.which('ffmpeg'):
        parser.error('Set ELEVENLABS_API_KEY in the environment and install FFmpeg first.')
    payload = {'text': script['text'], 'model_id': 'eleven_v4',
               'voice_settings': {'stability': 0.5}, 'seed': 1987}
    request = Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128',
                      headers={'xi-api-key': key, 'Content-Type': 'application/json'},
                      data=json.dumps(payload).encode())
    folder = root / 'assets/intros'
    with TemporaryDirectory(dir=folder) as temp:
        raw, finished = Path(temp) / 'raw.mp3', Path(temp) / 'finished.mp3'
        with urlopen(request, timeout=60) as response:
            if response.headers.get_content_maintype() != 'audio':
                raise ValueError('Expected ElevenLabs audio')
            raw.write_bytes(response.read())
        master(raw, finished)
        finished.replace(folder / (args.intro + '.mp3'))


if __name__ == '__main__':
    main()
