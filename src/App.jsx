import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  MapPin,
  X,
  ArrowRight,
  MessageCircle,
} from 'lucide-react';
import { TREATMENTS, AVAILABLE_SLOTS } from './data/treatments';
import { supabase, isSupabaseConfigured } from './lib/supabase';

function LotusMark({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 64 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 6C27.5 14.5 26.5 23.5 32 34C37.5 23.5 36.5 14.5 32 6Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M32 34C23 27 16.5 18.5 16 11C23.5 13.5 29 21 32 34Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M32 34C41 27 47.5 18.5 48 11C40.5 13.5 35 21 32 34Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M32 36C20 34 10.5 28.5 6 21.5C15 21.5 24.5 26.5 32 36Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M32 36C44 34 53.5 28.5 58 21.5C49 21.5 39.5 26.5 32 36Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 40H52"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedTreatment, setSelectedTreatment] = useState(TREATMENTS[0]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [bookedSlots, setBookedSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const categories = ['Todos', 'Facial', 'Corporal', 'Integral'];

  const filteredTreatments =
    selectedCategory === 'Todos'
      ? TREATMENTS
      : TREATMENTS.filter((item) => item.category === selectedCategory);

  useEffect(() => {
    async function loadBookedSlots() {
      if (!isSupabaseConfigured || !selectedDate) {
        setBookedSlots([]);
        return;
      }

      const { data, error } = await supabase
        .from('appointments')
        .select('appointment_time')
        .eq('appointment_date', selectedDate)
        .neq('status', 'cancelled');

      if (!error && data) {
        const normalized = data.map((row) =>
          String(row.appointment_time).slice(0, 5)
        );
        setBookedSlots(normalized);
      }
    }

    loadBookedSlots();
  }, [selectedDate]);

  function openBookingWithTreatment(treatment = TREATMENTS[0]) {
    setSelectedTreatment(treatment);
    setSelectedSlot('');
    setBookingSuccess(null);
    setErrorMsg('');
    setBookingOpen(true);
  }

  async function handleConfirmBooking(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!clientName.trim() || !clientPhone.trim() || !selectedSlot) {
      setErrorMsg('Completá tu nombre, teléfono y elegí un horario disponible.');
      return;
    }

    setSubmitting(true);

    const payload = {
      treatment_id: null,
      client_name: clientName.trim(),
      client_phone: clientPhone.trim(),
      appointment_date: selectedDate,
      appointment_time: `${selectedSlot}:00`,
      status: 'confirmed',
      notes: `Tratamiento: ${selectedTreatment.name}${notes.trim() ? ` | ${notes.trim()}` : ''}`,
    };

    if (!isSupabaseConfigured) {
      setTimeout(() => {
        setSubmitting(false);
        setBookingSuccess({
          treatment: selectedTreatment.name,
          date: selectedDate,
          time: selectedSlot,
          name: clientName.trim(),
          demoMode: true,
        });
      }, 450);
      return;
    }

    const { error } = await supabase.from('appointments').insert([payload]);

    setSubmitting(false);

    if (error) {
      if (error.code === '23505') {
        setErrorMsg('Ese horario acaba de ocuparse. Elegí otro disponible.');
        setBookedSlots((prev) => [...new Set([...prev, selectedSlot])]);
        setSelectedSlot('');
      } else {
        setErrorMsg('No se pudo registrar el turno. Intentá nuevamente.');
      }
      return;
    }

    setBookedSlots((prev) => [...new Set([...prev, selectedSlot])]);
    setBookingSuccess({
      treatment: selectedTreatment.name,
      date: selectedDate,
      time: selectedSlot,
      name: clientName.trim(),
      demoMode: false,
    });
    setClientName('');
    setClientPhone('');
    setNotes('');
  }

  function buildWhatsAppUrl(info) {
    const text = `Hola Harmony Balance! Reservé un turno desde la web:%0A• Paciente: ${info.name}%0A• Tratamiento: ${info.treatment}%0A• Fecha: ${info.date}%0A• Horario: ${info.time} hs`;
    return `https://wa.me/?text=${text}`;
  }

  return (
    <div className="min-h-screen bg-harmony-bg text-harmony-ink selection:bg-harmony-nude">
      {/* Navbar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-harmony-bg/90 border-b border-harmony-nude">
        <div className="max-w-6xl mx-auto px-5 h-20 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3 text-harmony-ink">
            <LotusMark className="w-9 h-9 text-harmony-gold" />
            <div className="leading-none">
              <span className="block font-serif text-lg tracking-[0.18em] uppercase">
                Harmony Balance
              </span>
              <span className="block text-[10px] tracking-[0.25em] uppercase text-harmony-muted mt-1">
                Estética Integral
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm text-harmony-muted">
            <a href="#tratamientos" className="hover:text-harmony-ink transition">
              Tratamientos
            </a>
            <a href="#filosofia" className="hover:text-harmony-ink transition">
              Filosofía
            </a>
            <a href="#ubicacion" className="hover:text-harmony-ink transition">
              Villa Allende
            </a>
          </nav>

          <button
            onClick={() => openBookingWithTreatment(TREATMENTS[0])}
            className="px-5 py-2.5 rounded-full bg-harmony-ink text-harmony-bg text-xs uppercase tracking-[0.16em] hover:bg-harmony-gold-dark transition cursor-pointer"
          >
            Reservar turno
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-20 md:py-28 px-5">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-harmony-surface border border-harmony-nude text-xs uppercase tracking-[0.2em] text-harmony-gold-dark mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Villa Allende • Cuidado Facial y Corporal</span>
          </div>

          <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl font-normal leading-[1.05] tracking-tight text-harmony-ink">
            Belleza, armonía y{' '}
            <span className="font-script text-6xl sm:text-7xl md:text-8xl text-harmony-gold-dark font-normal block sm:inline">
              bienestar
            </span>
          </h1>

          <p className="mt-6 max-w-2xl mx-auto text-base sm:text-lg text-harmony-muted leading-relaxed">
            Armonización facial, rejuvenecimiento, mesoterapia y tratamientos
            personalizados pensados para resaltar tu mejor versión con naturalidad.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => openBookingWithTreatment(TREATMENTS[0])}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-harmony-gold text-white text-sm font-medium tracking-wide hover:bg-harmony-gold-dark transition cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>Agendar mi turno</span>
            </button>

            <a
              href="#tratamientos"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-harmony-surface border border-harmony-nude text-harmony-ink text-sm font-medium hover:bg-harmony-nude/60 transition"
            >
              <span>Ver tratamientos</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Catálogo de Tratamientos */}
      <section id="tratamientos" className="py-16 px-5 border-t border-harmony-nude/70">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-harmony-gold-dark">
                Carta de servicios
              </p>
              <h2 className="font-serif text-4xl md:text-5xl mt-2">
                Tratamientos a tu medida
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] transition cursor-pointer ${
                      active
                        ? 'bg-harmony-ink text-harmony-bg'
                        : 'bg-harmony-surface text-harmony-muted hover:text-harmony-ink border border-harmony-nude'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTreatments.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between p-7 rounded-2xl bg-harmony-surface/75 border border-harmony-nude hover:border-harmony-gold transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs uppercase tracking-[0.16em] text-harmony-gold-dark mb-3">
                    <span>{item.category}</span>
                    <span>{item.tag}</span>
                  </div>

                  <h3 className="font-serif text-2xl text-harmony-ink">
                    {item.name}
                  </h3>

                  <p className="mt-3 text-sm text-harmony-muted leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-7 pt-5 border-t border-harmony-nude flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-harmony-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-harmony-gold-dark" />
                      {item.duration} min
                    </span>
                    <span className="font-medium text-harmony-ink text-sm">
                      {item.price}
                    </span>
                  </div>

                  <button
                    onClick={() => openBookingWithTreatment(item)}
                    className="px-4 py-2 rounded-full bg-harmony-bg border border-harmony-gold text-harmony-ink text-xs uppercase tracking-[0.14em] hover:bg-harmony-gold hover:text-white transition cursor-pointer"
                  >
                    Reservar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Filosofía */}
      <section id="filosofia" className="py-20 px-5 bg-harmony-surface/60 border-y border-harmony-nude">
        <div className="max-w-4xl mx-auto text-center">
          <LotusMark className="w-12 h-12 text-harmony-gold mx-auto mb-5" />
          <blockquote className="font-serif italic text-3xl sm:text-4xl text-harmony-ink leading-snug">
            “La piel responde a lo que haces todos los días, no a lo que haces de vez en cuando.”
          </blockquote>
          <p className="mt-5 text-sm uppercase tracking-[0.2em] text-harmony-muted">
            Tu piel, nuestra prioridad • Harmony Balance
          </p>
        </div>
      </section>

      {/* Ubicación y Footer */}
      <footer id="ubicacion" className="py-14 px-5">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-2xl tracking-[0.12em] uppercase">
              Harmony Balance
            </p>
            <p className="mt-2 inline-flex items-center gap-2 text-sm text-harmony-muted">
              <MapPin className="w-4 h-4 text-harmony-gold-dark" />
              Villa Allende, Córdoba — Atención con turno previo
            </p>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://www.instagram.com/harmonybalance.estetic"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-harmony-surface border border-harmony-nude text-sm hover:border-harmony-gold transition"
            >
              <InstagramIcon className="w-4 h-4 text-harmony-gold-dark" />
              <span>@harmonybalance.estetic</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Modal de Reserva conectado a Supabase */}
      {bookingOpen && (
        <div className="fixed inset-0 z-50 bg-harmony-ink/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-harmony-bg border border-harmony-nude p-6 sm:p-8 shadow-xl relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setBookingOpen(false)}
              aria-label="Cerrar modal"
              className="absolute top-5 right-5 p-2 rounded-full text-harmony-muted hover:bg-harmony-surface hover:text-harmony-ink transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {bookingSuccess ? (
              <div className="text-center py-6">
                <CheckCircle2 className="w-14 h-14 text-harmony-gold-dark mx-auto mb-4" />
                <h3 className="font-serif text-3xl">¡Turno registrado!</h3>
                <p className="mt-2 text-sm text-harmony-muted">
                  Te esperamos el <strong>{bookingSuccess.date}</strong> a las{' '}
                  <strong>{bookingSuccess.time} hs</strong> para{' '}
                  <strong>{bookingSuccess.treatment}</strong>.
                </p>
                {bookingSuccess.demoMode && (
                  <p className="mt-3 text-xs text-harmony-gold-dark bg-harmony-surface px-3 py-2 rounded-xl">
                    Modo vista previa: conectá las variables de Supabase en el
                    archivo <code>.env</code> para guardar en base real.
                  </p>
                )}

                <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
                  <a
                    href={buildWhatsAppUrl(bookingSuccess)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-harmony-ink text-harmony-bg text-xs uppercase tracking-[0.15em]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar por WhatsApp</span>
                  </a>
                  <button
                    onClick={() => setBookingOpen(false)}
                    className="px-5 py-3 rounded-full bg-harmony-surface border border-harmony-nude text-xs uppercase tracking-[0.15em] cursor-pointer"
                  >
                    Listo
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-harmony-gold-dark">
                    Reserva online
                  </p>
                  <h3 className="font-serif text-3xl mt-1">Solicitar turno</h3>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-[0.14em] text-harmony-muted mb-1.5">
                    Tratamiento
                  </label>
                  <select
                    value={selectedTreatment.id}
                    onChange={(e) => {
                      const found = TREATMENTS.find(
                        (t) => t.id === e.target.value
                      );
                      if (found) setSelectedTreatment(found);
                    }}
                    className="w-full rounded-xl bg-harmony-surface border border-harmony-nude px-3.5 py-2.5 text-sm focus:outline-none focus:border-harmony-gold"
                  >
                    {TREATMENTS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.duration} min — {t.price})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-[0.14em] text-harmony-muted mb-1.5">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedSlot('');
                    }}
                    className="w-full rounded-xl bg-harmony-surface border border-harmony-nude px-3.5 py-2.5 text-sm focus:outline-none focus:border-harmony-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-[0.14em] text-harmony-muted mb-1.5">
                    Horario disponible
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {AVAILABLE_SLOTS.map((slot) => {
                      const taken = bookedSlots.includes(slot);
                      const active = selectedSlot === slot;
                      return (
                        <button
                          type="button"
                          key={slot}
                          disabled={taken}
                          onClick={() => setSelectedSlot(slot)}
                          className={`py-2 rounded-xl text-xs font-medium border transition ${
                            taken
                              ? 'bg-harmony-nude/40 text-harmony-muted/50 border-transparent cursor-not-allowed line-through'
                              : active
                              ? 'bg-harmony-gold text-white border-harmony-gold cursor-pointer'
                              : 'bg-harmony-surface text-harmony-ink border-harmony-nude hover:border-harmony-gold cursor-pointer'
                          }`}
                        >
                          {slot} hs
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs uppercase tracking-[0.14em] text-harmony-muted mb-1.5">
                      Tu nombre
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Valentina Gómez"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full rounded-xl bg-harmony-surface border border-harmony-nude px-3.5 py-2.5 text-sm focus:outline-none focus:border-harmony-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.14em] text-harmony-muted mb-1.5">
                      WhatsApp / Teléfono
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="Ej. 351 555 1234"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full rounded-xl bg-harmony-surface border border-harmony-nude px-3.5 py-2.5 text-sm focus:outline-none focus:border-harmony-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-[0.14em] text-harmony-muted mb-1.5">
                    Consulta o comentario (opcional)
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Contanos si tenés alguna duda sobre tu piel..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl bg-harmony-surface border border-harmony-nude px-3.5 py-2.5 text-sm focus:outline-none focus:border-harmony-gold resize-none"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-harmony-ink text-harmony-bg text-xs uppercase tracking-[0.18em] hover:bg-harmony-gold-dark transition cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Confirmando turno...' : 'Confirmar reserva'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}