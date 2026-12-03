import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Star,
  Users,
  Zap,
  ArrowRight,
  ArrowLeft,
  Coffee,
  Sparkles,
  Crown,
  ShieldCheck,
  Check,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  saveDonationRecord,
  DonationData,
  getDonationStats,
  sendDonationNotification,
} from "../utils/donationUtils";
import { isLowRamOrReducedMotion } from "../utils/downloadCache";
import { LiquidToggle } from "../components/common/LiquidGlassControls";

interface PayPalDetails {
  id?: string;
  purchase_units?: Array<{
    payments?: {
      captures?: Array<{
        id?: string;
        amount?: { value?: string };
      }>;
    };
  }>;
}

interface PayPalActions {
  order: {
    create: (data: object) => Promise<string>;
    capture: () => Promise<PayPalDetails>;
  };
}

interface PayPalButtonProps {
  amount: number;
  onSuccess: (details: PayPalDetails) => void;
  onError: (error: unknown) => void;
}

interface DonationTier {
  amount: number;
  label: string;
  description: string;
  popular?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const DONATION_TIERS: DonationTier[] = [
  {
    amount: 5,
    label: "Coffee",
    description: "Buy us a coffee",
    icon: Coffee,
  },
  {
    amount: 15,
    label: "Supporter",
    description: "Keep streams fast",
    popular: true,
    icon: Heart,
  },
  {
    amount: 30,
    label: "Patron",
    description: "Fund new features",
    icon: Sparkles,
  },
  {
    amount: 50,
    label: "Sponsor",
    description: "Power the platform",
    icon: Crown,
  },
];

const QUICK_CUSTOM_PRESETS = [10, 25, 100];

// PayPal Button Component (stable callbacks via refs so typing donor details never reloads SDK)
const PayPalButton: React.FC<PayPalButtonProps> = React.memo(
  ({ amount, onSuccess, onError }) => {
    const [buttonId] = useState(
      () => `paypal-button-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    );
    const [sdkState, setSdkState] = useState<"loading" | "ready" | "missing" | "error">(
      "loading"
    );

    const onSuccessRef = useRef(onSuccess);
    const onErrorRef = useRef(onError);
    useEffect(() => {
      onSuccessRef.current = onSuccess;
      onErrorRef.current = onError;
    }, [onSuccess, onError]);

    useEffect(() => {
      let isMounted = true;
      const clientId = import.meta.env.VITE_PAYPAL_CLIENT_ID;

      if (!clientId) {
        setSdkState("missing");
        return;
      }

      setSdkState("loading");

      const renderPayPalButton = () => {
        if (!isMounted) return;
        const container = document.getElementById(buttonId);
        if (!window.paypal || !container) return;

        container.innerHTML = "";
        try {
          window.paypal
            .Buttons({
              createOrder: (_data: unknown, actions: PayPalActions) => {
                return actions.order.create({
                  purchase_units: [
                    {
                      amount: {
                        value: amount.toFixed(2),
                      },
                      description:
                        "Donation to MovieZone - Thank you for your support!",
                    },
                  ],
                });
              },
              onApprove: async (_data: unknown, actions: PayPalActions) => {
                try {
                  const details = await actions.order.capture();
                  onSuccessRef.current(details);
                } catch (error) {
                  onErrorRef.current(error);
                }
              },
              onError: (error: unknown) => {
                console.error("PayPal error:", error);
                onErrorRef.current(error);
              },
              style: {
                color: "silver",
                shape: "pill",
                label: "donate",
                height: 46,
                tagline: false,
              },
            })
            .render(`#${buttonId}`);
          setSdkState("ready");
        } catch (err) {
          console.error("Failed to render PayPal button:", err);
          setSdkState("error");
        }
      };

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src^="https://www.paypal.com/sdk/js"]'
      );

      if (!window.paypal && !existingScript) {
        const script = document.createElement("script");
        script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=USD`;
        script.async = true;
        script.onload = () => {
          if (isMounted) renderPayPalButton();
        };
        script.onerror = () => {
          if (isMounted) {
            setSdkState("error");
            toast.error("Failed to load PayPal. Please refresh and try again.");
          }
        };
        document.head.appendChild(script);
      } else if (window.paypal) {
        renderPayPalButton();
      } else if (existingScript) {
        existingScript.addEventListener("load", renderPayPalButton, {
          once: true,
        });
      }

      return () => {
        isMounted = false;
        const container = document.getElementById(buttonId);
        if (container) {
          container.innerHTML = "";
        }
      };
    }, [amount, buttonId]);

    if (sdkState === "missing") {
      return (
        <div className="glass-chip flex items-start gap-3 rounded-[18px] p-4 text-xs sm:text-sm text-neutral-300">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            PayPal checkout isn&apos;t configured in this environment yet. Set{" "}
            <code className="px-1.5 py-0.5 rounded bg-white/10 text-white text-xs">
              VITE_PAYPAL_CLIENT_ID
            </code>{" "}
            to enable live donations.
          </p>
        </div>
      );
    }

    if (sdkState === "error") {
      return (
        <div className="glass-chip flex items-center gap-3 rounded-[18px] p-4 text-xs sm:text-sm text-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Unable to connect to PayPal right now. Please refresh and try again.</span>
        </div>
      );
    }

    return (
      <div className="relative w-full min-h-[48px]">
        {sdkState === "loading" && (
          <div className="h-[46px] w-full rounded-full skeleton-shimmer" />
        )}
        <div
          id={buttonId}
          className={`w-full transition-opacity duration-200 ${
            sdkState === "ready" ? "opacity-100" : "opacity-0 h-0 overflow-hidden"
          }`}
        />
      </div>
    );
  }
);

function Donate() {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [showPayment, setShowPayment] = useState(false);
  const [donorName, setDonorName] = useState("");
  const [message, setMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [donationStats, setDonationStats] = useState(() => getDonationStats());

  const reduceMotion = isLowRamOrReducedMotion();

  useEffect(() => {
    document.title = "Support MovieZone - Donate";
  }, []);

  const formattedStats = useMemo(
    () => ({
      totalAmount: donationStats.totalAmount.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      }),
      donationCount: donationStats.donationCount.toLocaleString("en-US"),
    }),
    [donationStats]
  );

  const selectedTierLabel = useMemo(() => {
    if (!selectedAmount) return "Custom";
    return (
      DONATION_TIERS.find((d) => d.amount === selectedAmount)?.label ||
      "Custom Support"
    );
  }, [selectedAmount]);

  const handleAmountSelect = useCallback((amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount("");
    setShowPayment(true);
  }, []);

  const handleCustomAmount = useCallback(() => {
    const amount = parseFloat(customAmount);
    if (Number.isFinite(amount) && amount >= 1) {
      setSelectedAmount(Number(amount.toFixed(2)));
      setShowPayment(true);
    } else {
      toast.error("Please enter a valid amount (minimum $1)");
    }
  }, [customAmount]);

  const handlePaymentSuccess = useCallback(
    async (details: PayPalDetails) => {
      toast.success("Thank you for your generous support!");

      try {
        const capture = details?.purchase_units?.[0]?.payments?.captures?.[0];
        const paypalOrderId =
          capture?.id ||
          details?.id ||
          (window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : `txn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
        const amountPaid = parseFloat(
          capture?.amount?.value ?? `${selectedAmount ?? 0}`
        );

        if (!amountPaid || !selectedAmount) {
          throw new Error("Missing donation details");
        }

        const donationRecord: DonationData = {
          paypalOrderId,
          amount: amountPaid,
          donorName: isAnonymous ? undefined : donorName.trim() || undefined,
          message: message.trim() || undefined,
          isAnonymous,
          timestamp: new Date().toISOString(),
          tier:
            DONATION_TIERS.find((d) => d.amount === selectedAmount)?.label ||
            "Custom",
        };

        await saveDonationRecord(donationRecord);
        await sendDonationNotification(donationRecord);
        setDonationStats(getDonationStats());
      } catch (error) {
        console.error("Failed to record donation:", error);
        toast.error(
          "We received your payment but failed to record the donation locally."
        );
      }

      setSelectedAmount(null);
      setCustomAmount("");
      setShowPayment(false);
      setDonorName("");
      setMessage("");
      setIsAnonymous(false);
    },
    [selectedAmount, isAnonymous, donorName, message]
  );

  const handlePaymentError = useCallback((error: unknown) => {
    toast.error("Payment failed. Please try again.");
    console.error("Payment error:", error);
  }, []);

  return (
    <div className="relative min-h-screen pt-24 sm:pt-28 pb-20 px-4 md:px-8 lg:px-16">
      <div className="relative z-10 max-w-5xl mx-auto space-y-8 sm:space-y-10">
        {/* Hero Section */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
          className="text-center space-y-5"
        >
          <div className="flex flex-col items-center gap-4">
            <div className="liquid-glass liquid-refract-orb inline-flex items-center justify-center w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full">
              <Heart className="w-7 h-7 sm:w-8 sm:h-8 text-white fill-white/20" />
            </div>

            <span className="glass-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] text-neutral-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Community Powered · 100% Free
            </span>
          </div>

          <h1 className="font-display text-gradient text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.06]">
            Support MovieZone
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-neutral-300 max-w-2xl mx-auto leading-relaxed">
            Help us keep MovieZone fast, ad-free, and open for everyone. Every
            contribution goes directly toward servers, mirrors, and new features.
          </p>

          {/* Liquid Glass Stat Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-1">
            <div className="glass-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm text-neutral-200">
              <Users className="w-3.5 h-3.5 text-neutral-300" />
              <span className="font-semibold text-white">
                {formattedStats.donationCount}
              </span>
              <span className="text-neutral-400">supporters</span>
            </div>

            <div className="glass-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm text-neutral-200">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span className="font-semibold text-white">
                {formattedStats.totalAmount}
              </span>
              <span className="text-neutral-400">raised</span>
            </div>

            <div className="glass-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm text-neutral-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-neutral-300">Zero ads · Always free</span>
            </div>
          </div>
        </motion.div>

        {/* Main Interactive Liquid Glass Panel */}
        <AnimatePresence mode="wait" initial={false}>
          {!showPayment ? (
            <motion.div
              key="tier-selection"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
              className="space-y-8"
            >
              {/* Tier & Custom Amount Container */}
              <section className="liquid-glass rounded-[28px] p-5 sm:p-8 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-white/10">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                      Choose a support tier
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                      Select a preset contribution or enter any custom amount below.
                    </p>
                  </div>
                  <span className="glass-chip self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs text-neutral-300">
                    One-time · USD
                  </span>
                </div>

                {/* Preset Tiers Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                  {DONATION_TIERS.map((tier) => {
                    const Icon = tier.icon;
                    return (
                      <button
                        type="button"
                        key={tier.amount}
                        onClick={() => handleAmountSelect(tier.amount)}
                        className={`glass-chip group relative flex flex-col items-start text-left p-5 sm:p-6 rounded-[22px] transition-all duration-300 ease-ios hover:-translate-y-1 hover:border-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                          tier.popular
                            ? "ring-1 ring-white/35 bg-gradient-to-b from-white/[0.12] via-white/[0.04] to-black/30"
                            : ""
                        }`}
                      >
                        {tier.popular && (
                          <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-white text-neutral-950 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm">
                            <Sparkles className="w-2.5 h-2.5" />
                            Popular
                          </span>
                        )}

                        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white/[0.08] border border-white/15 mb-4 group-hover:scale-105 transition-transform duration-300 ease-spring">
                          <Icon className="w-4 h-4 text-white" />
                        </div>

                        <div className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                          ${tier.amount}
                        </div>

                        <div className="text-sm font-semibold text-neutral-100 mt-1.5">
                          {tier.label}
                        </div>

                        <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                          {tier.description}
                        </p>

                        <div className="mt-5 pt-3 border-t border-white/10 w-full flex items-center justify-between text-xs font-medium text-neutral-300 group-hover:text-white transition-colors">
                          <span>Select tier</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Amount Frosted Bar */}
                <div className="glass-chip rounded-[22px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-semibold text-white">
                      Or enter a custom amount
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-neutral-400 mr-1">
                        Quick fill:
                      </span>
                      {QUICK_CUSTOM_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCustomAmount(String(preset))}
                          className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-white/[0.06] border border-white/10 text-neutral-300 hover:bg-white/15 hover:text-white transition-colors"
                        >
                          ${preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCustomAmount();
                    }}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto"
                  >
                    <div className="relative flex-1 sm:w-52">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 font-semibold">
                        $
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        placeholder="25.00"
                        aria-label="Custom donation amount in USD"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        className="w-full rounded-full border border-white/15 bg-white/[0.06] pl-8 pr-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-white/35 focus:bg-white/[0.10]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-primary shine px-6 py-2.5 text-sm shrink-0"
                    >
                      <span className="shine-bar" />
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </section>

              {/* Why Your Support Matters */}
              <section className="liquid-glass rounded-[28px] p-5 sm:p-8">
                <div className="text-center max-w-xl mx-auto mb-6">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
                    Where your support goes
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                    Transparent, community-first infrastructure with no paywalls.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="glass-chip rounded-[22px] p-5 space-y-3">
                    <div className="w-10 h-10 rounded-full bg-white/[0.07] border border-white/15 flex items-center justify-center">
                      <Zap className="w-4 h-4 text-amber-300" />
                    </div>
                    <h4 className="font-semibold text-white text-sm sm:text-base">
                      Fast Servers & Mirrors
                    </h4>
                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                      Keeps proxies, metadata caching, and stream mirrors online
                      24/7 with low latency.
                    </p>
                  </div>

                  <div className="glass-chip rounded-[22px] p-5 space-y-3">
                    <div className="w-10 h-10 rounded-full bg-white/[0.07] border border-white/15 flex items-center justify-center">
                      <Star className="w-4 h-4 text-white" />
                    </div>
                    <h4 className="font-semibold text-white text-sm sm:text-base">
                      New Features & Polish
                    </h4>
                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                      Funds ongoing UI upgrades, subtitle tools, watchlists, and
                      performance optimizations.
                    </p>
                  </div>

                  <div className="glass-chip rounded-[22px] p-5 space-y-3">
                    <div className="w-10 h-10 rounded-full bg-white/[0.07] border border-white/15 flex items-center justify-center">
                      <Users className="w-4 h-4 text-emerald-300" />
                    </div>
                    <h4 className="font-semibold text-white text-sm sm:text-base">
                      100% Free & Ad-Free
                    </h4>
                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                      No intrusive popups, trackers, or locked tiers — open access
                      for every viewer.
                    </p>
                  </div>
                </div>
              </section>
            </motion.div>
          ) : (
            /* Liquid Glass Checkout Section */
            <motion.div
              key="payment-checkout"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
              className="max-w-xl mx-auto"
            >
              <section className="liquid-glass liquid-glass-strong rounded-[28px] p-5 sm:p-8 space-y-6">
                {/* Top Summary Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowPayment(false)}
                    className="btn-glass px-3.5 py-1.5 text-xs sm:text-sm"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change amount</span>
                  </button>

                  <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-neutral-200">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    {selectedTierLabel}
                  </span>
                </div>

                {/* Amount Display */}
                <div className="glass-chip rounded-[22px] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                      <Heart className="w-5 h-5 text-white fill-white/20" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-neutral-400 font-medium">
                        Your contribution
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                        ${selectedAmount?.toFixed(2)}{" "}
                        <span className="text-sm font-medium text-neutral-400">
                          USD
                        </span>
                      </h2>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-400/10 border border-emerald-400/25 px-3 py-1 text-xs font-medium text-emerald-300">
                    <Check className="w-3 h-3" />
                    Ready
                  </span>
                </div>

                {/* Optional Donor Details */}
                <div className="space-y-4">
                  {/* iOS 26 Liquid Glass Anonymous Toggle */}
                  <div
                    onClick={() => setIsAnonymous((v) => !v)}
                    className="glass-chip w-full flex items-center justify-between gap-4 rounded-[18px] px-4 py-3 cursor-pointer select-none transition-colors hover:border-white/25"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">
                        Donate anonymously
                      </div>
                      <div className="text-xs text-neutral-400">
                        Hide your name from supporter records
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <LiquidToggle
                        checked={isAnonymous}
                        onChange={setIsAnonymous}
                        ariaLabel="Donate anonymously"
                      />
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {!isAnonymous && (
                      <motion.div
                        key="donor-name-field"
                        initial={
                          reduceMotion ? false : { height: 0, opacity: 0 }
                        }
                        animate={{ height: "auto", opacity: 1 }}
                        exit={
                          reduceMotion ? undefined : { height: 0, opacity: 0 }
                        }
                        transition={{
                          duration: 0.2,
                          ease: [0.32, 0.72, 0, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <div className="pt-0.5">
                          <label
                            htmlFor="donor-name"
                            className="block text-xs font-medium text-neutral-300 mb-1.5 pl-1"
                          >
                            Your name (optional)
                          </label>
                          <input
                            id="donor-name"
                            type="text"
                            placeholder="Enter your name"
                            value={donorName}
                            onChange={(e) => setDonorName(e.target.value)}
                            className="w-full rounded-[16px] border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-white/35 focus:bg-white/[0.10]"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <label
                      htmlFor="donor-message"
                      className="block text-xs font-medium text-neutral-300 mb-1.5 pl-1"
                    >
                      Message (optional)
                    </label>
                    <textarea
                      id="donor-message"
                      placeholder="Leave a note for the MovieZone team..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                      className="w-full rounded-[16px] border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-white/35 focus:bg-white/[0.10] resize-none"
                    />
                  </div>
                </div>

                {/* PayPal Checkout Area */}
                <div className="space-y-3 pt-1">
                  <PayPalButton
                    amount={selectedAmount || 0}
                    onSuccess={handlePaymentSuccess}
                    onError={handlePaymentError}
                  />

                  <div className="flex items-center justify-center gap-1.5 text-[11px] sm:text-xs text-neutral-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Secure encrypted checkout powered by PayPal.
                    </span>
                  </div>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Extend window interface for PayPal
declare global {
  interface Window {
    paypal: {
      Buttons: (config: object) => { render: (selector: string) => void };
    };
  }
}

export default Donate;
