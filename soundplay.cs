using System.Diagnostics;
using System.IO;
using NAudio;
using NAudio.Wave;

namespace MyWpfApp
{
    public static class PlaySound
    {
        public const string ApplySound = "applysound.mp3";
        public const string ProgramOpenedSound = "programopened.mp3";
        public const string ButtonClickedSound = "butclickedsound.mp3";
        public const string SettingsSound = "settings_sound.mp3";

        public const string ExitSound = "turnoff_sound.mp3";

        public static void Play(string fileName)
        {
            var filePath = Path.IsPathRooted(fileName)
                ? fileName
                : Path.Combine(AppContext.BaseDirectory, fileName);
            if (!File.Exists(filePath))
            {
                Trace.TraceError($"Sound file was not found: {filePath}");
                return;
            }

            AudioFileReader? audioFile = null;
            WaveOutEvent? outputDevice = null;
            try
            {
                var reader = audioFile = new AudioFileReader(filePath);
                var device = outputDevice = new WaveOutEvent();
                device.PlaybackStopped += (_, args) =>
                {
                    if (args.Exception is not null)
                    {
                        Trace.TraceError($"Sound playback failed: {args.Exception}");
                    }

                    device.Dispose();
                    reader.Dispose();
                };

                device.Init(reader);
                device.Play();
            }
            catch (Exception exception) when (
                exception is IOException or InvalidOperationException or ArgumentException or MmException)
            {
                outputDevice?.Dispose();
                audioFile?.Dispose();
                Trace.TraceError($"Sound playback failed for '{filePath}': {exception}");
            }
        }
    }
}
