using System.IO;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace MyWpfApp;

public sealed class UserProfile
{
    public string? Mode { get; set; }
    public string Name { get; set; } = string.Empty;
    public string BusinessName { get; set; } = string.Empty;
    public string BusinessCategory { get; set; } = string.Empty;
    public bool BusinessSetupComplete { get; set; }
    public decimal Balance { get; set; }
    public bool IsSetupComplete { get; set; }
    public string Theme { get; set; } = "dark";
    public string Language { get; set; } = "ru";
    public string Currency { get; set; } = "";
    public bool IsAnimationsEnabled { get; set; } = true;
    public bool IsCurrencySelected { get; set; }
    public List<Transaction> Transactions { get; set; } = [];
    public List<RecurringExpense> RecurringExpenses { get; set; } = [];
    public List<RecurringIncome> RecurringIncomes { get; set; } = [];
    public bool HasCompletedSavingsGoalSetup { get; set; }
    public SavingsGoal? SavingsGoal { get; set; }
}

public sealed class SavingsGoal
{
    public string Description { get; set; } = string.Empty;
    public decimal TargetAmount { get; set; }
}

public static class SaveFile
{
    private static readonly string ProfilePath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "MoniWatch",
        "profile.mw");

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static UserProfile? FileLoad()
    {
        if (!File.Exists(ProfilePath))
        {
            return null;
        }

        var json = File.ReadAllText(ProfilePath);
        return JsonSerializer.Deserialize<UserProfile>(json, JsonOptions);
    }

    public static void FileSave(UserProfile profile)
    {
        ArgumentNullException.ThrowIfNull(profile);

        var directory = Path.GetDirectoryName(ProfilePath)
            ?? throw new InvalidOperationException("Не удалось определить папку сохранения профиля.");
        Directory.CreateDirectory(directory);

        var json = JsonSerializer.Serialize(profile, JsonOptions);
        var temporaryPath = ProfilePath + ".tmp";
        File.WriteAllText(temporaryPath, json);
        File.Move(temporaryPath, ProfilePath, overwrite: true);
    }
}
