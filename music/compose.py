"""Render the original 16-bar score of 花间留影 to a stereo WAV (Python + NumPy)."""
import sys
import wave

import numpy as np

RATE = 48000
BEAT = 60 / 96
mix = np.zeros((40 * RATE, 2))
rng = np.random.default_rng(1124)

# Root and upper voices of each bar, in MIDI notes.
chords = [
    (48, [55, 59, 64, 67]), (47, [55, 59, 62, 67]),
    (45, [55, 60, 64, 67]), (41, [53, 57, 60, 64]),
    (50, [53, 57, 60, 64]), (43, [55, 59, 62, 69]),
    (48, [55, 59, 64, 67]), (45, [55, 60, 64, 69]),
    (41, [53, 57, 60, 64]), (43, [53, 57, 62, 67]),
    (48, [55, 59, 64, 67]), (52, [55, 59, 62, 67]),
    (41, [53, 57, 60, 64]), (50, [53, 57, 60, 65]),
    (43, [55, 59, 62, 67]), (43, [53, 59, 62, 67]),
]
# Each melody entry is (beat within bar, pitch, held beats).
melody = [
 [(0,76,1), (1.5,79,.5), (2,81,.8), (3,79,.7)],
 [(.5,74,.7), (1.5,71,.5), (2,74,1.5)],
 [(0,76,.8), (1,72,.7), (2,69,.8), (3,72,.7)],
 [(0,77,1.6), (2,76,.7), (3,72,.7)],
 [(0,74,1), (1.5,77,.5), (2,81,1.4)],
 [(0,79,1.5), (2,74,1.3)],
 [(0,76,1.4), (2,79,.7), (3,83,.8)],
 [(0,81,1.5), (2.5,76,1)],
 [(0,77,1.5), (2,76,.8), (3,72,.7)],
 [(0,74,1.5), (2.5,71,.8)],
 [(0,76,1), (1.5,79,.5), (2,84,.9), (3,83,.6)],
 [(0,79,.8), (1,76,.7), (2,74,1.5)],
 [(0,77,1), (1.5,81,.6), (2.5,79,.6), (3.5,76,.4)],
 [(0,74,1), (1.5,72,.6), (2.5,69,1)],
 [(0,71,.8), (1,74,.8), (2,79,1.4)],
 [(0,77,1), (1.5,74,.6), (2.5,71,.9)],
]

def note(beat, pitch, length, level, pan, voice):
    frequency = 440 * 2 ** ((pitch - 69) / 12)
    hold = length * BEAT
    t = np.arange(round((hold + .63) * RATE)) / RATE
    phase = 2 * np.pi * frequency * t
    if voice == 'keys':
        sound = sum(a * np.sin(k * phase) * np.exp(-d*t)
                    for k, a, d in [(1, 1, 2), (2.001,.34,3.7), (3.004,.19,5), (4.01,.09,7)])
        attack = .009
    elif voice == 'strings':
        sound = sum(np.sin(k * phase) * np.sin(.37*k*np.pi) / k**1.3 * np.exp(-(2.5+k)*t)
                    for k in range(1, 8))
        attack = .006
    elif voice == 'bass':
        sound = (np.sin(phase)+.27*np.sin(2*phase)+.07*np.sin(3*phase))*np.exp(-2*t)
        attack = .022
    else:  # A small bell, with a short inharmonic attack and a softer tail.
        sound = (.8*np.sin(phase)*np.exp(-2.7*t)+.20*np.sin(2.76*phase)*np.exp(-7*t)
                 +.10*np.sin(4.1*phase)*np.exp(-10*t))
        attack = .005
    sound *= (1-np.exp(-t/attack))*np.exp(-np.maximum(t-hold,0)/.088)*level
    start = round(beat*BEAT*RATE)
    idx = (start + np.arange(len(t))) % len(mix)
    mix[idx] += sound[:,None] * [np.cos(pan*np.pi/2),np.sin(pan*np.pi/2)]

for bar, ((root, upper), phrase) in enumerate(zip(chords, melody)):
    base = bar * 4
    quiet = 4 <= bar <= 8
    note(base,root,1.25,.24,.51,'bass')
    if not quiet:
        note(base+2.52,root+7,.65,.13,.53,'bass')
    for offset, index in [(0,0),(.52,1),(1.5,2),(2,1),(2.54,3),(3.5,2)]:
        if quiet and offset in (1.5,2.54):continue
        note(base+offset+rng.uniform(.004,.023),upper[index],.7,.12*rng.uniform(.78,1.1),.26,'strings')
    for offset,pitch,length in phrase:
        note(base+offset+.025,pitch,length,.26 if not quiet else .20,.54,'keys')
    if bar in (1,3,10,12,14):
        note(base+3.52,upper[2]+12,.42,.07,.76,'bell')
# A descending bell answer around the camera flash at 17.15 s.
for beat,pitch,level in [(27.44,88,.16),(27.78,84,.105),(28.03,79,.08)]:
    note(beat,pitch,.85,level,.72,'bell')

dry=mix.copy()
for ms,gain in [(32,.085),(57,.065),(89,.04),(143,.029),(201,.017)]:
    mix += gain*np.roll(dry[:,::-1], round(ms*RATE/1000), axis=0)
mix *= .78/np.max(np.abs(mix))
with wave.open(sys.argv[1],'wb') as output:
    output.setparams((2,2,RATE,0,'NONE','not compressed'))
    output.writeframes((mix*32767).astype('<i2').tobytes())
