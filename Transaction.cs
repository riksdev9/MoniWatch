namespace MyWpfApp;

public enum TransactionType
{
    Income,
    Expense
}

public enum RecurrenceUnit
{
    Days,
    Weeks,
    Months,
    Years
}

public abstract class RecurringSchedule
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public decimal Amount { get; set; }
    public string Description { get; set; } = string.Empty;
    public int Interval { get; set; } = 1;
    public RecurrenceUnit Unit { get; set; }
    public DateTime NextDueDate { get; set; } = DateTime.Today;
    public abstract TransactionType Type { get; }

    public DateTime AdvanceDueDate()
    {
        if (Interval <= 0)
        {
            throw new InvalidOperationException("Интервал повторения должен быть больше нуля.");
        }

        return Unit switch
        {
            RecurrenceUnit.Days => NextDueDate.AddDays(Interval),
            RecurrenceUnit.Weeks => NextDueDate.AddDays(checked(Interval * 7)),
            RecurrenceUnit.Months => NextDueDate.AddMonths(Interval),
            RecurrenceUnit.Years => NextDueDate.AddYears(Interval),
            _ => throw new InvalidOperationException("Неизвестный период повторения.")
        };
    }
}

public sealed class RecurringExpense : RecurringSchedule
{
    public override TransactionType Type => TransactionType.Expense;
}

public sealed class RecurringIncome : RecurringSchedule
{
    public override TransactionType Type => TransactionType.Income;
}

public sealed class Transaction
{
    public TransactionType Type { get; set; }
    public string Category { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Description { get; set; } = string.Empty;
    public DateTime Date { get; set; } = DateTime.Now;

    public decimal ApplyTo(decimal balance)
    {
        if (Amount <= 0)
        {
            throw new InvalidOperationException("Сумма транзакции должна быть больше нуля.");
        }

        return Type switch
        {
            TransactionType.Income => balance + Amount,
            TransactionType.Expense => balance - Amount,
            _ => throw new InvalidOperationException("Неизвестный тип транзакции.")
        };
    }
}
