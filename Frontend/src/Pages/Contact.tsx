import React, { useState, useEffect, useRef, useCallback } from "react";
import EmailIcon from "@mui/icons-material/Email";
import LocalPhoneIcon from "@mui/icons-material/LocalPhone";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import LocationPinIcon from "@mui/icons-material/LocationPin";
import SendIcon from "@mui/icons-material/Send";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import CloudIcon from "@mui/icons-material/Cloud";
import WifiOffIcon from "@mui/icons-material/WifiOff";

const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, "") ||
  "https://protfolio-backend-8p47.onrender.com";

interface ContactInfo {
  title: string;
  detail: string;
  icon: React.ReactElement;
  color: string;
  link: string;
  description?: string;
}

interface FormErrors {
  fullname?: string;
  email?: string;
  address?: string;
  message?: string;
}

interface ContactForm {
  fullname: string;
  email: string;
  address: string;
  message: string;
  company?: string;
  projectType?: string;
}

type BackendStatus = "checking" | "connected" | "disconnected" | "sleeping";

type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  type: ToastType;
  text: string;
}

const CONTACT_INFO: ContactInfo[] = [
  {
    title: "Email",
    detail: "adityaauchar40@gmail.com",
    icon: <EmailIcon fontSize="small" />,
    color: "from-blue-500 to-cyan-500",
    link: "mailto:adityaauchar40@gmail.com",
    description: "Direct email for inquiries",
  },
  {
    title: "Phone",
    detail: "+91 8097459014",
    icon: <LocalPhoneIcon fontSize="small" />,
    color: "from-green-500 to-emerald-500",
    link: "tel:+918097459014",
    description: "Available for calls",
  },
  {
    title: "LinkedIn",
    detail: "aditya-auchar-390147334",
    icon: <LinkedInIcon fontSize="small" />,
    color: "from-blue-600 to-blue-400",
    link: "https://www.linkedin.com/in/aditya-auchar-390147334/",
    description: "Professional network",
  },
  {
    title: "Location",
    detail: "Airoli, Navi Mumbai",
    icon: <LocationPinIcon fontSize="small" />,
    color: "from-purple-500 to-pink-500",
    link: "https://maps.google.com/?q=Airoli,Navi+Mumbai",
    description: "Based in Maharashtra, India",
  },
];

const PROJECT_TYPES = [
  { value: "general", label: "General Inquiry" },
  { value: "web", label: "Web Development" },
  { value: "mobile", label: "Mobile App" },
  { value: "backend", label: "Backend System" },
  { value: "consulting", label: "Consulting" },
  { value: "collaboration", label: "Collaboration" },
];

export default function Contact() {
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("checking");
  const [backendDetail, setBackendDetail] = useState<string>("Checking backend connection…");
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [form, setForm] = useState<ContactForm>({
    fullname: "",
    email: "",
    address: "",
    message: "",
    company: "",
    projectType: "general",
  });

  const sectionRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ---------------- Toast helper ---------------- */
  const showToast = useCallback((type: ToastType, text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 7000);
  }, []);

  /* ---------------- Intersection observer ---------------- */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setVisible(true);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /* ---------------- Online/offline ---------------- */
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      showToast("success", "Network connection restored.");
      void checkBackend();
    };
    const onOffline = () => {
      setIsOnline(false);
      showToast("error", "Network connection lost.");
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- Backend health check ---------------- */
  const checkBackend = useCallback(async (): Promise<void> => {
    setBackendStatus("checking");
    setBackendDetail("Checking backend connection…");
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${API_URL}/api/health`, {
        method: "GET",
        signal: controller.signal,
        mode: "cors",
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setBackendStatus("connected");
      setBackendDetail("Backend connected");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      if (message.toLowerCase().includes("abort")) {
        setBackendStatus("sleeping");
        setBackendDetail("Backend waking up… first request can take ~50s.");
      } else {
        setBackendStatus("disconnected");
        setBackendDetail("Backend unreachable");
      }
    }
  }, []);

  useEffect(() => {
    // Give Render's free tier time to wake up before checking
    const t = setTimeout(() => void checkBackend(), 1500);
    return () => clearTimeout(t);
  }, [checkBackend]);

  /* ---------------- Form validation ---------------- */
  function validate(): boolean {
    const next: FormErrors = {};
    if (!form.fullname.trim() || form.fullname.trim().length < 2)
      next.fullname = "Full name is required (min 2 characters).";
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = "Enter a valid email address.";
    if (!form.address.trim() || form.address.trim().length < 5)
      next.address = "Address is required (min 5 characters).";
    if (!form.message.trim() || form.message.trim().length < 10)
      next.message = "Message is required (min 10 characters).";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleChange(field: keyof ContactForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  /* ---------------- Submit ---------------- */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) {
      showToast("error", "Please fix the validation errors.");
      return;
    }
    if (!isOnline) {
      showToast("error", "You are offline. Reconnect and try again.");
      return;
    }
    setSubmitting(true);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const payload = {
        fullname: form.fullname.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        message: form.message.trim(),
        company: form.company?.trim() || undefined,
        projectType: form.projectType || "general",
      };
      const res = await fetch(`${API_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
        mode: "cors",
      });
      clearTimeout(timer);
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      showToast("success", data.message || "Message saved successfully.");
      setForm({
        fullname: "",
        email: "",
        address: "",
        message: "",
        company: "",
        projectType: "general",
      });
      setErrors({});
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      if (message.toLowerCase().includes("abort")) {
        showToast("error", "Request timed out. The server may be waking up — try again in 30s.");
      } else {
        showToast("error", message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast("success", `${label} copied to clipboard`))
      .catch(() => showToast("error", "Could not copy to clipboard"));
  }

  const submitDisabled = submitting || !isOnline || backendStatus !== "connected";

  /* ---------------- Render ---------------- */
  return (
    <section
      ref={sectionRef}
      id="contact"
      className="relative overflow-hidden bg-gradient-to-b from-gray-50/50 to-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          className={`mb-12 text-center transition-all duration-700 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-red-600">
            <span className="h-0.5 w-6 bg-red-500" />
            Get In Touch
            <span className="h-0.5 w-6 bg-red-500" />
          </p>
          <h2 className="mb-4 text-3xl font-bold text-gray-900 sm:text-4xl lg:text-5xl">
            Let&rsquo;s Work Together
          </h2>
          <p className="mx-auto max-w-2xl text-base text-gray-600 sm:text-lg">
            Ready to bring your ideas to life? Let&rsquo;s discuss your project and
            create something amazing together.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Left: contact info */}
          <div
            className={`transition-all duration-1000 ${
              visible ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0"
            }`}
          >
            <div className="rounded-3xl border border-gray-100 bg-white/90 p-6 shadow-2xl backdrop-blur-lg sm:p-8 lg:p-10">
              <h3 className="mb-4 text-2xl font-bold text-gray-900 lg:text-3xl">
                Contact <span className="text-blue-600">Information</span>
              </h3>
              <p className="mb-6 text-gray-600">
                I&rsquo;m open to new opportunities and collaborative projects. Let&rsquo;s connect.
              </p>
              <ul className="space-y-3">
                {CONTACT_INFO.map((item) => (
                  <li
                    key={item.title}
                    onClick={() => copyToClipboard(item.detail, item.title)}
                    className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-gray-200 bg-white/80 p-4 transition-all hover:border-blue-200 hover:shadow-lg"
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r ${item.color} text-white shadow-sm`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-gray-500">{item.title}</p>
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {item.detail}
                      </p>
                      {item.description && (
                        <p className="text-xs text-gray-500">{item.description}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              {/* Backend status */}
              <div className="mt-6 rounded-2xl border border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {backendStatus === "connected" ? (
                      <CloudIcon className="text-green-500" fontSize="small" />
                    ) : backendStatus === "checking" || backendStatus === "sleeping" ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                    ) : (
                      <WifiOffIcon className="text-red-500" fontSize="small" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {backendStatus === "connected"
                          ? "Database connected"
                          : backendStatus === "checking"
                            ? "Checking…"
                            : backendStatus === "sleeping"
                              ? "Backend waking up…"
                              : "Database offline"}
                      </p>
                      <p className="text-xs text-gray-600">{backendDetail}</p>
                    </div>
                  </div>
                  {backendStatus !== "connected" && isOnline && (
                    <button
                      type="button"
                      onClick={() => void checkBackend()}
                      className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right: form */}
          <div
            className={`transition-all duration-1000 ${
              visible ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
            }`}
          >
            <div className="rounded-3xl border border-gray-100 bg-white/95 p-6 shadow-2xl backdrop-blur-lg sm:p-8 lg:p-10">
              <h3 className="mb-2 text-2xl font-bold text-gray-900 lg:text-3xl">
                Send Me a <span className="text-blue-600">Message</span>
              </h3>
              <p className="mb-6 text-sm text-gray-600">
                Fill out the form and your message will be saved directly to the database.
              </p>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Name + Email */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fullname" className="mb-2 block text-sm font-semibold text-gray-700">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="fullname"
                      type="text"
                      name="fullname"
                      autoComplete="name"
                      value={form.fullname}
                      onChange={(e) => handleChange("fullname", e.target.value)}
                      disabled={submitting}
                      aria-invalid={!!errors.fullname}
                      className={`w-full rounded-xl border-2 bg-white/80 px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                        errors.fullname
                          ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                          : "border-gray-300 focus:border-blue-500 focus:ring-blue-500/20"
                      }`}
                      placeholder="John Doe"
                    />
                    {errors.fullname && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                        <ErrorIcon sx={{ fontSize: 14 }} /> {errors.fullname}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-semibold text-gray-700">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      disabled={submitting}
                      aria-invalid={!!errors.email}
                      className={`w-full rounded-xl border-2 bg-white/80 px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                        errors.email
                          ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                          : "border-gray-300 focus:border-blue-500 focus:ring-blue-500/20"
                      }`}
                      placeholder="john@example.com"
                    />
                    {errors.email && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                        <ErrorIcon sx={{ fontSize: 14 }} /> {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                {/* Address */}
                <div>
                  <label htmlFor="address" className="mb-2 block text-sm font-semibold text-gray-700">
                    Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="address"
                    type="text"
                    name="address"
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    disabled={submitting}
                    aria-invalid={!!errors.address}
                    className={`w-full rounded-xl border-2 bg-white/80 px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                      errors.address
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                        : "border-gray-300 focus:border-blue-500 focus:ring-blue-500/20"
                    }`}
                    placeholder="123 Main St, City, Country"
                  />
                  {errors.address && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                      <ErrorIcon sx={{ fontSize: 14 }} /> {errors.address}
                    </p>
                  )}
                </div>

                {/* Company + project type */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="company" className="mb-2 block text-sm font-semibold text-gray-700">
                      Company <span className="text-gray-400">(optional)</span>
                    </label>
                    <input
                      id="company"
                      type="text"
                      autoComplete="organization"
                      value={form.company}
                      onChange={(e) => handleChange("company", e.target.value)}
                      disabled={submitting}
                      className="w-full rounded-xl border-2 border-gray-300 bg-white/80 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      placeholder="Your company"
                    />
                  </div>
                  <div>
                    <label htmlFor="projectType" className="mb-2 block text-sm font-semibold text-gray-700">
                      Project Type
                    </label>
                    <select
                      id="projectType"
                      value={form.projectType}
                      onChange={(e) => handleChange("projectType", e.target.value)}
                      disabled={submitting}
                      className="w-full rounded-xl border-2 border-gray-300 bg-white/80 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {PROJECT_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Message */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label htmlFor="message" className="block text-sm font-semibold text-gray-700">
                      Message <span className="text-red-500">*</span>
                    </label>
                    <span className="text-xs text-gray-500">{form.message.length}/2000</span>
                  </div>
                  <textarea
                    id="message"
                    rows={5}
                    maxLength={2000}
                    value={form.message}
                    onChange={(e) => handleChange("message", e.target.value)}
                    disabled={submitting}
                    aria-invalid={!!errors.message}
                    className={`w-full resize-y rounded-xl border-2 bg-white/80 px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                      errors.message
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                        : "border-gray-300 focus:border-blue-500 focus:ring-blue-500/20"
                    }`}
                    placeholder="Describe your project or inquiry…"
                  />
                  {errors.message && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                      <ErrorIcon sx={{ fontSize: 14 }} /> {errors.message}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                  <button
                    type="submit"
                    disabled={submitDisabled}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-4 text-sm font-bold text-white shadow-lg transition hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <SendIcon fontSize="small" />
                        Send Message
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        fullname: "",
                        email: "",
                        address: "",
                        message: "",
                        company: "",
                        projectType: "general",
                      });
                      setErrors({});
                      showToast("info", "Form reset");
                    }}
                    disabled={submitting}
                    className="rounded-xl border-2 border-gray-300 bg-white px-6 py-4 text-sm font-semibold text-gray-700 transition hover:border-gray-400 disabled:opacity-60"
                  >
                    Reset
                  </button>
                </div>

                {!isOnline && (
                  <p className="text-xs text-red-500">
                    You&rsquo;re offline. Reconnect to submit.
                  </p>
                )}
                {backendStatus !== "connected" && isOnline && (
                  <p className="text-xs text-yellow-600">
                    Backend is{" "}
                    {backendStatus === "sleeping" ? "waking up" : "not reachable"} —
                    submission may fail until it connects.
                  </p>
                )}
              </form>

              <p className="mt-6 border-t border-gray-200 pt-4 text-center text-xs text-gray-500">
                Your message is saved to the database. I typically reply within 24–48 hours.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed right-4 top-4 z-50 flex max-w-sm items-start gap-3 rounded-xl border-l-4 px-4 py-3 shadow-xl backdrop-blur ${
            toast.type === "success"
              ? "border-green-500 bg-green-50 text-green-800"
              : toast.type === "error"
                ? "border-red-500 bg-red-50 text-red-800"
                : toast.type === "warning"
                  ? "border-yellow-500 bg-yellow-50 text-yellow-800"
                  : "border-blue-500 bg-blue-50 text-blue-800"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircleIcon className="mt-0.5 text-green-500" fontSize="small" />
          ) : toast.type === "info" ? (
            <div className="mt-1 h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          ) : (
            <ErrorIcon
              className={`mt-0.5 ${toast.type === "warning" ? "text-yellow-500" : "text-red-500"}`}
              fontSize="small"
            />
          )}
          <p className="flex-1 text-sm">{toast.text}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Close"
          >
            ×
          </button>
        </div>
      )}
    </section>
  );
}