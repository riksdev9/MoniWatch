using System.Runtime.CompilerServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;

namespace MyWpfApp.Animations;

public static class AnimationHelper
{
    public static readonly TimeSpan ScreenTransitionDuration = TimeSpan.FromMilliseconds(300);
    public static readonly TimeSpan OverlayTransitionDuration = TimeSpan.FromMilliseconds(180);
    public static readonly TimeSpan TransactionEntryDuration = TimeSpan.FromMilliseconds(500);
    public static readonly TimeSpan BalanceColorDuration = TimeSpan.FromMilliseconds(200);
    public static readonly Color IncomeColor = Color.FromRgb(76, 175, 80);
    public static readonly Color ExpenseColor = Color.FromRgb(244, 67, 54);

    private static readonly ConditionalWeakTable<TextBlock, BalanceAnimationState> BalanceStates = new();
    private static readonly ConditionalWeakTable<Grid, OverlayAnimationState> OverlayStates = new();

    public static bool IsEnabled(bool preference)
    {
        return preference && SystemParameters.ClientAreaAnimation;
    }

    public static void TransitionScreen(Grid outgoing, Grid incoming, bool enabled, Action completed)
    {
        if (!IsEnabled(enabled))
        {
            outgoing.Visibility = Visibility.Collapsed;
            outgoing.Opacity = 1;
            incoming.Visibility = Visibility.Visible;
            incoming.Opacity = 1;
            completed();
            return;
        }

        var outgoingTransform = new TranslateTransform();
        var incomingTransform = new TranslateTransform(24, 0);
        outgoing.RenderTransform = outgoingTransform;
        incoming.RenderTransform = incomingTransform;
        incoming.RenderTransformOrigin = new Point(0.5, 0.5);
        incoming.Opacity = 0;
        incoming.Visibility = Visibility.Visible;

        var outgoingOpacity = CreateDoubleAnimation(1, 0, ScreenTransitionDuration);
        outgoingOpacity.Completed += (_, _) =>
        {
            outgoing.BeginAnimation(UIElement.OpacityProperty, null);
            outgoingTransform.BeginAnimation(TranslateTransform.XProperty, null);
            outgoing.Visibility = Visibility.Collapsed;
            outgoing.Opacity = 1;
            outgoing.RenderTransform = Transform.Identity;
            completed();
        };
        outgoing.BeginAnimation(UIElement.OpacityProperty, outgoingOpacity, HandoffBehavior.SnapshotAndReplace);
        outgoingTransform.BeginAnimation(
            TranslateTransform.XProperty,
            CreateDoubleAnimation(0, -24, ScreenTransitionDuration),
            HandoffBehavior.SnapshotAndReplace);

        var incomingOpacity = CreateDoubleAnimation(0, 1, ScreenTransitionDuration);
        incomingOpacity.Completed += (_, _) =>
        {
            incoming.BeginAnimation(UIElement.OpacityProperty, null);
            incomingTransform.BeginAnimation(TranslateTransform.XProperty, null);
            incoming.Opacity = 1;
            incoming.RenderTransform = Transform.Identity;
        };
        incoming.BeginAnimation(UIElement.OpacityProperty, incomingOpacity, HandoffBehavior.SnapshotAndReplace);
        incomingTransform.BeginAnimation(
            TranslateTransform.XProperty,
            CreateDoubleAnimation(24, 0, ScreenTransitionDuration),
            HandoffBehavior.SnapshotAndReplace);
    }

    public static void ShowOverlay(Grid overlay, bool enabled)
    {
        var state = OverlayStates.GetValue(overlay, _ => new OverlayAnimationState());
        var token = ++state.Token;
        var scale = overlay.RenderTransform as ScaleTransform ?? new ScaleTransform();
        overlay.RenderTransformOrigin = new Point(0.5, 0.5);
        overlay.RenderTransform = scale;
        overlay.Visibility = Visibility.Visible;

        if (!IsEnabled(enabled))
        {
            ClearOverlayAnimations(overlay, scale);
            overlay.Opacity = 1;
            scale.ScaleX = 1;
            scale.ScaleY = 1;
            return;
        }

        ClearOverlayAnimations(overlay, scale);
        overlay.Opacity = 0;
        scale.ScaleX = 0.96;
        scale.ScaleY = 0.96;

        var opacity = CreateDoubleAnimation(0, 1, OverlayTransitionDuration);
        opacity.Completed += (_, _) =>
        {
            if (state.Token != token)
            {
                return;
            }

            overlay.BeginAnimation(UIElement.OpacityProperty, null);
            scale.BeginAnimation(ScaleTransform.ScaleXProperty, null);
            scale.BeginAnimation(ScaleTransform.ScaleYProperty, null);
            overlay.Opacity = 1;
            scale.ScaleX = 1;
            scale.ScaleY = 1;
        };
        overlay.BeginAnimation(UIElement.OpacityProperty, opacity, HandoffBehavior.SnapshotAndReplace);
        scale.BeginAnimation(
            ScaleTransform.ScaleXProperty,
            CreateDoubleAnimation(0.96, 1, OverlayTransitionDuration),
            HandoffBehavior.SnapshotAndReplace);
        scale.BeginAnimation(
            ScaleTransform.ScaleYProperty,
            CreateDoubleAnimation(0.96, 1, OverlayTransitionDuration),
            HandoffBehavior.SnapshotAndReplace);
    }

    public static void HideOverlay(Grid overlay, bool enabled, Action? completed = null)
    {
        if (overlay.Visibility != Visibility.Visible)
        {
            completed?.Invoke();
            return;
        }

        var state = OverlayStates.GetValue(overlay, _ => new OverlayAnimationState());
        var token = ++state.Token;
        var scale = overlay.RenderTransform as ScaleTransform ?? new ScaleTransform(1, 1);
        overlay.RenderTransformOrigin = new Point(0.5, 0.5);
        overlay.RenderTransform = scale;

        if (!IsEnabled(enabled))
        {
            ClearOverlayAnimations(overlay, scale);
            overlay.Visibility = Visibility.Collapsed;
            overlay.Opacity = 1;
            overlay.RenderTransform = Transform.Identity;
            completed?.Invoke();
            return;
        }

        var opacity = CreateDoubleAnimation(overlay.Opacity, 0, OverlayTransitionDuration);
        opacity.Completed += (_, _) =>
        {
            if (state.Token != token)
            {
                return;
            }

            ClearOverlayAnimations(overlay, scale);
            overlay.Visibility = Visibility.Collapsed;
            overlay.Opacity = 1;
            overlay.RenderTransform = Transform.Identity;
            completed?.Invoke();
        };
        overlay.BeginAnimation(UIElement.OpacityProperty, opacity, HandoffBehavior.SnapshotAndReplace);
        scale.BeginAnimation(
            ScaleTransform.ScaleXProperty,
            CreateDoubleAnimation(scale.ScaleX, 0.96, OverlayTransitionDuration),
            HandoffBehavior.SnapshotAndReplace);
        scale.BeginAnimation(
            ScaleTransform.ScaleYProperty,
            CreateDoubleAnimation(scale.ScaleY, 0.96, OverlayTransitionDuration),
            HandoffBehavior.SnapshotAndReplace);
    }

    public static Action? PlayTransactionEntry(
        FrameworkElement element,
        TimeSpan beginTime,
        bool enabled,
        Action? completed = null)
    {
        if (!IsEnabled(enabled))
        {
            element.Opacity = 1;
            completed?.Invoke();
            return null;
        }

        if (element.RenderTransform is not TransformGroup transforms)
        {
            return null;
        }

        if (transforms.IsFrozen)
        {
            transforms = transforms.Clone();
            element.RenderTransform = transforms;
        }

        var scale = transforms.Children.OfType<ScaleTransform>().FirstOrDefault();
        var rotate = transforms.Children.OfType<RotateTransform>().FirstOrDefault();
        if (scale is null || rotate is null)
        {
            return null;
        }

        if (scale.IsFrozen)
        {
            var mutableScale = scale.Clone();
            var index = transforms.Children.IndexOf(scale);
            transforms.Children[index] = mutableScale;
            scale = mutableScale;
        }

        if (rotate.IsFrozen)
        {
            var mutableRotate = rotate.Clone();
            var index = transforms.Children.IndexOf(rotate);
            transforms.Children[index] = mutableRotate;
            rotate = mutableRotate;
        }

        var isStopped = false;
        void SetFinalState()
        {
            element.BeginAnimation(UIElement.OpacityProperty, null);
            scale.BeginAnimation(ScaleTransform.ScaleXProperty, null);
            scale.BeginAnimation(ScaleTransform.ScaleYProperty, null);
            rotate.BeginAnimation(RotateTransform.AngleProperty, null);
            element.Opacity = 1;
            scale.ScaleX = 1;
            scale.ScaleY = 1;
            rotate.Angle = 0;
        }

        element.Opacity = 0;
        scale.ScaleX = 0.6;
        scale.ScaleY = 0.6;
        rotate.Angle = -180;

        var opacity = CreateDoubleAnimation(0, 1, TransactionEntryDuration, beginTime);
        opacity.Completed += (_, _) =>
        {
            if (isStopped)
            {
                return;
            }

            isStopped = true;
            SetFinalState();
            completed?.Invoke();
        };
        element.BeginAnimation(UIElement.OpacityProperty, opacity, HandoffBehavior.SnapshotAndReplace);
        scale.BeginAnimation(
            ScaleTransform.ScaleXProperty,
            CreateDoubleAnimation(0.6, 1, TransactionEntryDuration, beginTime),
            HandoffBehavior.SnapshotAndReplace);
        scale.BeginAnimation(
            ScaleTransform.ScaleYProperty,
            CreateDoubleAnimation(0.6, 1, TransactionEntryDuration, beginTime),
            HandoffBehavior.SnapshotAndReplace);
        rotate.BeginAnimation(
            RotateTransform.AngleProperty,
            CreateDoubleAnimation(-180, 0, TransactionEntryDuration, beginTime),
            HandoffBehavior.SnapshotAndReplace);

        return () =>
        {
            if (isStopped)
            {
                return;
            }

            isStopped = true;
            SetFinalState();
        };
    }

    public static void AnimateBalance(
        TextBlock target,
        double from,
        double to,
        Color changeColor,
        Func<Color> getThemeColor,
        Action restoreThemeBrush,
        Func<double, string> format,
        bool enabled)
    {
        var state = BalanceStates.GetValue(target, _ => new BalanceAnimationState());
        var currentNumber = state.HasStarted ? state.Proxy.Value : from;
        var currentColor = state.AnimatedBrush?.Color ??
                           (target.Foreground as SolidColorBrush)?.Color ??
                           getThemeColor();

        StopNumberAnimation(state, preserveValue: false);
        StopColorAnimation(state, preserveColor: false);
        state.Proxy.Target = target;
        state.Proxy.Format = format;
        state.Proxy.Value = currentNumber;
        target.Text = format(currentNumber);

        if (!IsEnabled(enabled))
        {
            state.Proxy.Value = to;
            target.Text = format(to);
            state.HasStarted = false;
            restoreThemeBrush();
            return;
        }

        state.HasStarted = true;
        var numberAnimation = CreateDoubleAnimation(currentNumber, to, TransactionEntryDuration);
        numberAnimation.Completed += (_, _) =>
        {
            if (!ReferenceEquals(state.NumberAnimation, numberAnimation))
            {
                return;
            }

            state.Proxy.BeginAnimation(BalanceValueProxy.ValueProperty, null);
            state.Proxy.Value = to;
            target.Text = format(to);
            state.NumberAnimation = null;
        };
        state.NumberAnimation = numberAnimation;
        state.Proxy.BeginAnimation(
            BalanceValueProxy.ValueProperty,
            numberAnimation,
            HandoffBehavior.SnapshotAndReplace);

        var brush = new SolidColorBrush(currentColor);
        state.AnimatedBrush = brush;
        target.Foreground = brush;
        StartBalanceColorAnimation(state, changeColor, getThemeColor, restoreThemeBrush);
    }

    public static void StopBalanceAnimation(
        TextBlock target,
        double finalValue,
        Action restoreThemeBrush,
        Func<double, string> format)
    {
        if (BalanceStates.TryGetValue(target, out var state))
        {
            StopNumberAnimation(state, preserveValue: false);
            StopColorAnimation(state, preserveColor: false);
            state.Proxy.Value = finalValue;
            state.HasStarted = false;
            state.AnimatedBrush = null;
        }

        target.Text = format(finalValue);
        restoreThemeBrush();
    }

    private static void StartBalanceColorAnimation(
        BalanceAnimationState state,
        Color changeColor,
        Func<Color> getThemeColor,
        Action restoreThemeBrush)
    {
        var brush = state.AnimatedBrush!;
        var colorAnimation = new ColorAnimation(brush.Color, changeColor, BalanceColorDuration)
        {
            EasingFunction = CreateEase(),
            FillBehavior = FillBehavior.Stop
        };
        colorAnimation.Completed += (_, _) =>
        {
            if (!ReferenceEquals(state.ColorAnimation, colorAnimation))
            {
                return;
            }

            brush.BeginAnimation(SolidColorBrush.ColorProperty, null);
            brush.Color = changeColor;
            state.ColorAnimation = null;
            state.ColorTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(320) };
            state.ColorTimer.Tick += (_, _) =>
            {
                state.ColorTimer?.Stop();
                state.ColorTimer = null;
                StartRestoreColorAnimation(state, getThemeColor(), restoreThemeBrush);
            };
            state.ColorTimer.Start();
        };
        state.ColorAnimation = colorAnimation;
        brush.BeginAnimation(
            SolidColorBrush.ColorProperty,
            colorAnimation,
            HandoffBehavior.SnapshotAndReplace);
    }

    private static void StartRestoreColorAnimation(
        BalanceAnimationState state,
        Color themeColor,
        Action restoreThemeBrush)
    {
        var brush = state.AnimatedBrush;
        if (brush is null)
        {
            restoreThemeBrush();
            return;
        }

        var animation = new ColorAnimation(brush.Color, themeColor, BalanceColorDuration)
        {
            EasingFunction = CreateEase(),
            FillBehavior = FillBehavior.Stop
        };
        animation.Completed += (_, _) =>
        {
            if (!ReferenceEquals(state.ColorAnimation, animation))
            {
                return;
            }

            brush.BeginAnimation(SolidColorBrush.ColorProperty, null);
            brush.Color = themeColor;
            state.ColorAnimation = null;
            state.AnimatedBrush = null;
            state.HasStarted = false;
            restoreThemeBrush();
        };
        state.ColorAnimation = animation;
        brush.BeginAnimation(
            SolidColorBrush.ColorProperty,
            animation,
            HandoffBehavior.SnapshotAndReplace);
    }

    private static void StopNumberAnimation(BalanceAnimationState state, bool preserveValue)
    {
        if (state.NumberAnimation is null)
        {
            return;
        }

        var currentValue = state.Proxy.Value;
        state.Proxy.BeginAnimation(BalanceValueProxy.ValueProperty, null);
        state.NumberAnimation = null;
        if (preserveValue)
        {
            state.Proxy.Value = currentValue;
        }
    }

    private static void StopColorAnimation(BalanceAnimationState state, bool preserveColor)
    {
        state.ColorTimer?.Stop();
        state.ColorTimer = null;

        var brush = state.AnimatedBrush;
        if (brush is null)
        {
            state.ColorAnimation = null;
            return;
        }

        var currentColor = brush.Color;
        brush.BeginAnimation(SolidColorBrush.ColorProperty, null);
        state.ColorAnimation = null;
        if (preserveColor)
        {
            brush.Color = currentColor;
        }
    }

    private static void ClearOverlayAnimations(Grid overlay, ScaleTransform scale)
    {
        overlay.BeginAnimation(UIElement.OpacityProperty, null);
        scale.BeginAnimation(ScaleTransform.ScaleXProperty, null);
        scale.BeginAnimation(ScaleTransform.ScaleYProperty, null);
    }

    private static DoubleAnimation CreateDoubleAnimation(
        double from,
        double to,
        TimeSpan duration,
        TimeSpan? beginTime = null)
    {
        return new DoubleAnimation(from, to, duration)
        {
            BeginTime = beginTime ?? TimeSpan.Zero,
            EasingFunction = CreateEase(),
            FillBehavior = FillBehavior.Stop
        };
    }

    private static CubicEase CreateEase()
    {
        var easing = new CubicEase { EasingMode = EasingMode.EaseOut };
        if (easing.CanFreeze)
        {
            easing.Freeze();
        }

        return easing;
    }

    private sealed class OverlayAnimationState
    {
        public int Token { get; set; }
    }

    private sealed class BalanceAnimationState
    {
        public BalanceValueProxy Proxy { get; } = new();
        public SolidColorBrush? AnimatedBrush { get; set; }
        public DoubleAnimation? NumberAnimation { get; set; }
        public ColorAnimation? ColorAnimation { get; set; }
        public DispatcherTimer? ColorTimer { get; set; }
        public bool HasStarted { get; set; }
    }

    private sealed class BalanceValueProxy : Animatable
    {
        public static readonly DependencyProperty ValueProperty = DependencyProperty.Register(
            nameof(Value),
            typeof(double),
            typeof(BalanceValueProxy),
            new PropertyMetadata(0d, OnValueChanged));

        public double Value
        {
            get => (double)GetValue(ValueProperty);
            set => SetValue(ValueProperty, value);
        }

        public TextBlock? Target { get; set; }
        public Func<double, string>? Format { get; set; }

        protected override Freezable CreateInstanceCore()
        {
            return new BalanceValueProxy();
        }

        private static void OnValueChanged(DependencyObject dependencyObject, DependencyPropertyChangedEventArgs e)
        {
            var proxy = (BalanceValueProxy)dependencyObject;
            if (proxy.Target is not null && proxy.Format is not null)
            {
                proxy.Target.Text = proxy.Format((double)e.NewValue);
            }
        }
    }
}
