using System.IO;
using System.Runtime.InteropServices;
using System.Security;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Windows;
using System.Windows.Interop;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;
using System.Threading.Tasks;
namespace MyWpfApp;

public partial class MainWindow : Window
{
    private const int WmSettingChange = 0x001A;
    private const int WmThemeChanged = 0x031A;
    private const int DwmaUseImmersiveDarkMode = 20;
    private const int DwmaUseImmersiveDarkModeBeforeWindows11 = 19;

    private static readonly JsonSerializerOptions BridgeJsonOptions = new()
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private UserProfile _profile = new();
    private HwndSource? _windowSource;
    private bool _isExiting;
    public MainWindow()
    {
        InitializeComponent();
        SourceInitialized += MainWindow_SourceInitialized;
        Loaded += MainWindow_Loaded;
        Closing += MainWindow_Closing;
    }

    private async void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        try
        {
            _profile = SaveFile.FileLoad() ?? new UserProfile();
            _profile.Transactions ??= [];
            _profile.RecurringExpenses ??= [];
            _profile.RecurringIncomes ??= [];
            _profile.Name ??= string.Empty;

            var valutes = new Valutes();
            var currencies = new[]
            {
                valutes.Currency1,
                valutes.Currency2,
                valutes.Currency3,
                valutes.Currency4
            };
            if (!currencies.Contains(_profile.Currency))
            {
                _profile.Currency = currencies[0];
            }

            await AppWebView.EnsureCoreWebView2Async();
            AppWebView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            AppWebView.CoreWebView2.Settings.IsZoomControlEnabled = false;
            AppWebView.CoreWebView2.Settings.IsStatusBarEnabled = false;
            AppWebView.CoreWebView2.WebMessageReceived += CoreWebView2_WebMessageReceived;
            AppWebView.Source = new Uri(Path.Combine(AppContext.BaseDirectory, "Web", "index.html"));
        }
        catch (Exception exception) when (
            exception is IOException or UnauthorizedAccessException or JsonException or
                InvalidOperationException or WebView2RuntimeNotFoundException)
        {
            MessageBox.Show(
                this,
                $"Не удалось запустить интерфейс MoniWatch.\n\n{exception.Message}",
                "MoniWatch",
                MessageBoxButton.OK,
                MessageBoxImage.Error);
            Close();
        }
    }
    private void MainWindow_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
{
    if (_isExiting)
    {
        return;
    }

    e.Cancel = true;

    if (AppWebView.CoreWebView2 is not null)
    {
        PostMessage(new { type = "confirmExit" });
    }
    else
    {
        _ = ExitWithSoundAsync();
    }
}
    private void CoreWebView2_WebMessageReceived(
        object? sender,
        CoreWebView2WebMessageReceivedEventArgs e)
    {
        string? requestId = null;
        try
        {
            using var message = JsonDocument.Parse(e.TryGetWebMessageAsString());
            var root = message.RootElement;
            if (root.TryGetProperty("id", out var idElement) && idElement.ValueKind == JsonValueKind.String)
            {
                requestId = idElement.GetString();
            }
            var type = root.GetProperty("type").GetString();
            switch (type)
            {
                case "ready":
                    PostMessage(new
                    {
                        type = "initialize",
                        profile = _profile,
                        currencies = GetCurrencies()
                    });
                    PlaySound.Play(PlaySound.ProgramOpenedSound);
                    break;
                case "saveProfile":
                    SaveProfile(root);
                    break;
                case "playSound":
                    PlayRequestedSound(root);
                    break;
                case "exit":
                    _ = ExitWithSoundAsync();
                    break;
            }
        }
        catch (Exception exception) when (
            exception is JsonException or InvalidOperationException or IOException or
                UnauthorizedAccessException or ArgumentException)
        {
            PostMessage(new
            {
                type = "error",
                id = requestId,
                message = _profile.Language == "en"
                    ? $"Could not process the request: {exception.Message}"
                    : $"Не удалось выполнить действие: {exception.Message}"
            });
        }
    }

    private void SaveProfile(JsonElement message)
    {
        var requestId = message.GetProperty("id").GetString();
        var profileElement = message.GetProperty("profile");
        var updatedProfile = profileElement.Deserialize<UserProfile>(BridgeJsonOptions)
            ?? throw new JsonException("Профиль не содержит данных.");
        updatedProfile.Transactions ??= [];
        updatedProfile.RecurringExpenses ??= [];
        updatedProfile.RecurringIncomes ??= [];
        updatedProfile.Name ??= string.Empty;

        SaveFile.FileSave(updatedProfile);
        _profile = updatedProfile;
        PostMessage(new
        {
            type = "saved",
            id = requestId,
            profile = _profile
        });
    }
    private async Task ExitWithSoundAsync()
{
    if (_isExiting)
    {
        return;
    }
    _isExiting = true;
    try
    {
        PlaySound.Play(PlaySound.ExitSound);
        await Task.Delay(1050);
    }
    catch
    {
        // Если звука нет или плеер упал, всё равно закрываем приложение
    }
    finally
    {
        Close();
    }
}
    private void PlayRequestedSound(JsonElement message)
    {
        var sound = message.GetProperty("sound").GetString();
        var fileName = sound switch
        {
            "click" => PlaySound.ButtonClickedSound,
            "apply" => PlaySound.ApplySound,
            "settings" => PlaySound.SettingsSound,
            _ => null
        };
        if (fileName is not null)
        {
            PlaySound.Play(fileName);
        }
    }

    private string[] GetCurrencies()
    {
        var valutes = new Valutes();
        return [valutes.Currency1, valutes.Currency2, valutes.Currency3, valutes.Currency4];
    }

    private void PostMessage(object message)
    {
        if (AppWebView.CoreWebView2 is not { } coreWebView)
        {
            return;
        }

        coreWebView.PostWebMessageAsJson(JsonSerializer.Serialize(message, BridgeJsonOptions));
    }

    private void MainWindow_SourceInitialized(object? sender, EventArgs e)
    {
        _windowSource = HwndSource.FromHwnd(new WindowInteropHelper(this).Handle);
        _windowSource?.AddHook(WindowProc);
        ApplySystemTitleBarTheme();
    }

    private IntPtr WindowProc(
        IntPtr hwnd,
        int message,
        IntPtr wParam,
        IntPtr lParam,
        ref bool handled)
    {
        if (message is WmSettingChange or WmThemeChanged)
        {
            Dispatcher.BeginInvoke(new Action(ApplySystemTitleBarTheme));
        }

        return IntPtr.Zero;
    }

    private void ApplySystemTitleBarTheme()
    {
        var windowHandle = new WindowInteropHelper(this).Handle;
        if (windowHandle == IntPtr.Zero)
        {
            return;
        }

        var darkMode = IsWindowsUsingDarkAppsTheme() ? 1 : 0;
        var result = DwmSetWindowAttribute(
            windowHandle,
            DwmaUseImmersiveDarkMode,
            ref darkMode,
            sizeof(int));
        if (result != 0)
        {
            DwmSetWindowAttribute(
                windowHandle,
                DwmaUseImmersiveDarkModeBeforeWindows11,
                ref darkMode,
                sizeof(int));
        }
    }

    private static bool IsWindowsUsingDarkAppsTheme()
    {
        const string personalizationKey = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(personalizationKey);
            return key?.GetValue("AppsUseLightTheme") is int useLightTheme && useLightTheme == 0;
        }
        catch (Exception exception) when (
            exception is IOException or UnauthorizedAccessException or SecurityException)
        {
            return false;
        } 
    }

    [DllImport("dwmapi.dll", PreserveSig = true)]
    private static extern int DwmSetWindowAttribute(
        IntPtr windowHandle,
        int attribute,
        ref int attributeValue,
        int attributeSize);

    protected override void OnClosed(EventArgs e)
    {
        _windowSource?.RemoveHook(WindowProc);
        _windowSource = null;
        base.OnClosed(e);
    }
}
