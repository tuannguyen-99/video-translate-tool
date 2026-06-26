import sys
from vieneu import Vieneu

    text = sys.argv[1]
    output = sys.argv[2]

    tts = Vieneu()

    audio = tts.infer(text,voice="Đức Trí")
   

    tts.save(audio, output)
