import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Check, X, Ban, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatPrice, formatUzDate, getNext7Days } from '../lib/format';
import { hapticNotification } from '../lib/telegram';

const TIME_SLOTS = ['09:30', '10:30', '11:00', '12:30', '14:00', '15:30', '17:00'];

export default function AdminSettingsPage({ adminId, onCatalogChanged, showToast }) {
  const [services, setServices] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [blockedSlots, setBlockedSlots] = useState([]);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [editPrice, setEditPrice] = useState('');

  // Block slot form
  const [blockForm, setBlockForm] = useState({
    doctor_id: '',
    date: getNext7Days()[0]?.iso || '',
    full_day: true,
    time_slot: '14:00',
    reason: '',
  });

  const [newSvc, setNewSvc] = useState({
    name: '',
    category: 'davolash',
    duration_min: 30,
    price: 250000,
    description: '',
  });
  const [newDoc, setNewDoc] = useState({
    name: '',
    specialty: '',
    experience_years: 5,
    photo_url: '/images/image_1.png',
  });

  const load = async () => {
    try {
      const [svcs, docs, blocks] = await Promise.all([
        api.getServices('all', true),
        api.getDoctors(true),
        api.getBlockedSlots(null, null, adminId),
      ]);
      setServices(svcs || []);
      setDoctors(docs || []);
      setBlockedSlots(blocks || []);
      if (docs?.length && !blockForm.doctor_id) {
        setBlockForm((prev) => ({ ...prev, doctor_id: String(docs[0].id) }));
      }
    } catch {
      showToast('Ma’lumotlarni yuklab bo‘lmadi', 'error');
    }
  };

  useEffect(() => {
    load();
  }, [adminId]);

  const handleAddBlock = async (e) => {
    e.preventDefault();
    if (!blockForm.doctor_id || !blockForm.date) return;
    try {
      await api.createBlockedSlot(
        {
          doctor_id: Number(blockForm.doctor_id),
          date: blockForm.date,
          time_slot: blockForm.full_day ? null : blockForm.time_slot,
          reason: blockForm.reason.trim(),
        },
        adminId
      );
      setBlockForm((prev) => ({ ...prev, reason: '' }));
      hapticNotification('success');
      showToast(blockForm.full_day ? 'Butun kun yopildi' : 'Soat yopildi');
      await load();
    } catch (err) {
      showToast(err.message || 'Xatolik yuz berdi', 'error');
    }
  };

  const handleRemoveBlock = async (id) => {
    try {
      await api.deleteBlockedSlot(id, adminId);
      hapticNotification('success');
      showToast('Vaqt qayta ochildi');
      await load();
    } catch (err) {
      showToast(err.message || 'Xatolik yuz berdi', 'error');
    }
  };

  const handleSavePrice = async (svc) => {
    try {
      await api.updateService(svc.id, { price: parseInt(editPrice || '0', 10) }, adminId);
      setEditingServiceId(null);
      hapticNotification('success');
      showToast('Narx yangilandi');
      await load();
      onCatalogChanged?.();
    } catch (err) {
      showToast(err.message || 'Xatolik yuz berdi', 'error');
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!newSvc.name.trim()) return;
    try {
      await api.createService(
        {
          ...newSvc,
          duration_min: Number(newSvc.duration_min),
          price: Number(newSvc.price),
        },
        adminId
      );
      setNewSvc({ name: '', category: 'davolash', duration_min: 30, price: 250000, description: '' });
      hapticNotification('success');
      showToast('Yangi xizmat qo‘shildi');
      await load();
      onCatalogChanged?.();
    } catch (err) {
      showToast(err.message || 'Xatolik yuz berdi', 'error');
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    if (!newDoc.name.trim() || !newDoc.specialty.trim()) return;
    try {
      await api.createDoctor(
        {
          ...newDoc,
          experience_years: Number(newDoc.experience_years),
        },
        adminId
      );
      setNewDoc({ name: '', specialty: '', experience_years: 5, photo_url: '/images/image_1.png' });
      hapticNotification('success');
      showToast('Yangi shifokor qo‘shildi');
      await load();
      onCatalogChanged?.();
    } catch (err) {
      showToast(err.message || 'Xatolik yuz berdi', 'error');
    }
  };

  return (
    <div className="flex flex-col flex-1">
      <header className="px-page-margin pt-gutter-xl pb-gutter-md">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Sozlamalar</h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Band vaqtlarni yopish, xizmatlar va shifokorlar boshqaruvi
        </p>
      </header>

      <main className="flex-1 px-page-margin pb-section flex flex-col gap-section">
        {/* Block Slots / Full Day Section */}
        <section className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface flex items-center gap-1.5">
            <Ban className="w-4 h-4 text-light-error" /> Shifokor vaqtini yopish
          </h2>

          <form
            onSubmit={handleAddBlock}
            className="bg-light-surface-container-lowest rounded-xl p-gutter-lg border border-light-outline-variant flex flex-col gap-gutter-sm shadow-clinical"
          >
            <div className="grid grid-cols-2 gap-2">
              <select
                value={blockForm.doctor_id}
                onChange={(e) => setBlockForm({ ...blockForm, doctor_id: e.target.value })}
                className="px-2 py-2 rounded-md border border-light-outline-variant text-body-sm bg-white"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={blockForm.date}
                onChange={(e) => setBlockForm({ ...blockForm, date: e.target.value })}
                className="px-2 py-2 rounded-md border border-light-outline-variant text-body-sm tabular-nums"
              />
            </div>

            <label className="flex items-center gap-2 py-1 font-body text-body-sm text-light-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={blockForm.full_day}
                onChange={(e) => setBlockForm({ ...blockForm, full_day: e.target.checked })}
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span>Butun kunni yopish</span>
            </label>

            {!blockForm.full_day ? (
              <div className="grid grid-cols-4 gap-1.5">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setBlockForm({ ...blockForm, time_slot: slot })}
                    className={`py-1.5 rounded-md font-label text-label-sm tabular-nums ${
                      blockForm.time_slot === slot
                        ? 'bg-light-error text-white'
                        : 'border border-light-outline-variant bg-white text-light-on-surface'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            ) : null}

            <input
              type="text"
              placeholder="Sabab (ixtiyoriy, masalan: Dam olish kuni)"
              value={blockForm.reason}
              onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
              className="px-3 py-2 rounded-md border border-light-outline-variant text-body-sm"
            />
            <button
              type="submit"
              className="py-2.5 rounded-md bg-light-error text-white font-label text-label-md hover:opacity-95"
            >
              🚫 Vaqtni yopish
            </button>
          </form>

          {blockedSlots.length > 0 ? (
            <div className="flex flex-col gap-gutter-xs">
              {blockedSlots.map((b) => (
                <div
                  key={b.id}
                  className="bg-light-surface-container-lowest rounded-lg px-gutter-md py-gutter-sm border border-light-outline-variant flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-title text-title-sm text-light-on-surface truncate">
                      {b.doctor_name} • {formatUzDate(b.date)}{' '}
                      <span className="text-light-error">
                        {b.time_slot ? `(${b.time_slot})` : '(Butun kun)'}
                      </span>
                    </div>
                    {b.reason ? (
                      <div className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {b.reason}
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBlock(b.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-mint-tint text-light-primary font-label text-label-sm shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Ochish
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {/* Services Price Edit */}
        <section className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface">Xizmatlar va narxlar</h2>
          <div className="flex flex-col gap-gutter-sm">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="bg-light-surface-container-lowest rounded-lg p-gutter-md border border-light-outline-variant flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-title text-title-sm text-light-on-surface truncate">
                    {svc.name}
                  </div>
                  <div className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {svc.duration_min} daq • {svc.category}
                  </div>
                </div>
                {editingServiceId === svc.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      className="w-28 px-2 py-1 rounded border border-light-primary text-body-sm tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleSavePrice(svc)}
                      className="p-1.5 rounded bg-light-primary text-white"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingServiceId(null)}
                      className="p-1.5 rounded bg-light-surface-container-low text-light-on-surface-variant"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingServiceId(svc.id);
                      setEditPrice(String(svc.price));
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-mint-tint text-light-primary font-label text-label-sm tabular-nums shrink-0"
                  >
                    <span>{formatPrice(svc.price)}</span>
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add Service Form */}
          <form
            onSubmit={handleAddService}
            className="bg-light-surface-container-lowest rounded-xl p-gutter-lg border border-light-outline-variant flex flex-col gap-gutter-sm"
          >
            <h3 className="font-title text-title-sm text-light-on-surface flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-light-primary" /> Yangi xizmat qo‘shish
            </h3>
            <input
              type="text"
              required
              placeholder="Xizmat nomi"
              value={newSvc.name}
              onChange={(e) => setNewSvc({ ...newSvc, name: e.target.value })}
              className="px-3 py-2 rounded-md border border-light-outline-variant text-body-md"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={newSvc.category}
                onChange={(e) => setNewSvc({ ...newSvc, category: e.target.value })}
                className="px-2 py-2 rounded-md border border-light-outline-variant text-body-sm bg-white"
              >
                <option value="davolash">Davolash</option>
                <option value="estetika">Estetika</option>
                <option value="implant">Implant</option>
              </select>
              <input
                type="number"
                placeholder="Daq"
                min="5"
                value={newSvc.duration_min}
                onChange={(e) => setNewSvc({ ...newSvc, duration_min: e.target.value })}
                className="px-2 py-2 rounded-md border border-light-outline-variant text-body-sm tabular-nums"
              />
              <input
                type="number"
                placeholder="Narx"
                min="0"
                step="1000"
                value={newSvc.price}
                onChange={(e) => setNewSvc({ ...newSvc, price: e.target.value })}
                className="px-2 py-2 rounded-md border border-light-outline-variant text-body-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95"
            >
              Xizmatni saqlash
            </button>
          </form>
        </section>

        {/* Doctors Section */}
        <section className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface">Shifokorlar</h2>
          <div className="flex flex-col gap-gutter-sm">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-light-surface-container-lowest rounded-lg p-gutter-md border border-light-outline-variant flex items-center gap-gutter-md"
              >
                <img
                  src={doc.photo_url || '/images/image_1.png'}
                  alt={doc.name}
                  className="w-11 h-11 rounded-full object-cover border border-light-outline-variant"
                />
                <div className="min-w-0">
                  <div className="font-title text-title-sm text-light-on-surface truncate">
                    {doc.name}
                  </div>
                  <div className="font-body text-body-sm text-light-on-surface-variant">
                    {doc.specialty} • {doc.experience_years} yil tajriba • {doc.rating} ★
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddDoctor}
            className="bg-light-surface-container-lowest rounded-xl p-gutter-lg border border-light-outline-variant flex flex-col gap-gutter-sm"
          >
            <h3 className="font-title text-title-sm text-light-on-surface flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-light-primary" /> Yangi shifokor qo‘shish
            </h3>
            <input
              type="text"
              required
              placeholder="Dr. Ism Familiya"
              value={newDoc.name}
              onChange={(e) => setNewDoc({ ...newDoc, name: e.target.value })}
              className="px-3 py-2 rounded-md border border-light-outline-variant text-body-md"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Mutaxassisligi"
                value={newDoc.specialty}
                onChange={(e) => setNewDoc({ ...newDoc, specialty: e.target.value })}
                className="px-3 py-2 rounded-md border border-light-outline-variant text-body-sm"
              />
              <input
                type="number"
                placeholder="Tajriba (yil)"
                min="0"
                value={newDoc.experience_years}
                onChange={(e) => setNewDoc({ ...newDoc, experience_years: e.target.value })}
                className="px-3 py-2 rounded-md border border-light-outline-variant text-body-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95"
            >
              Shifokorni qo‘shish
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
