import sys
import json
import speech_recognition as sr

def transcribe(audio_path, language='bn-IN'):
    r = sr.Recognizer()
    try:
        with sr.AudioFile(audio_path) as source:
            # Adjust for ambient noise and record
            r.adjust_for_ambient_noise(source, duration=0.2)
            audio = r.record(source)

        # First attempt with requested language
        try:
            text = r.recognize_google(audio, language=language)
            return {"success": True, "text": text, "language": language}
        except sr.UnknownValueError:
            # Fallback 1: Try English if primary was Bengali or Hindi
            if language != 'en-IN' and language != 'en-US':
                try:
                    text = r.recognize_google(audio, language='en-IN')
                    return {"success": True, "text": text, "language": "en-IN"}
                except Exception:
                    pass
            return {"success": False, "error": "No speech recognized. Please speak closer to the microphone."}
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({"success": False, "error": "Audio file path required"}))
        sys.exit(1)

    audio_file = sys.argv[1]
    lang = sys.argv[2] if len(sys.argv) > 2 else 'bn-IN'

    result = transcribe(audio_file, lang)
    print(json.dumps(result))
