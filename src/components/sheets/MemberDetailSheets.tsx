import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { App } from 'antd';
import { AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import { BRAND_ORDER, BRANDS, PAYMENT_METHODS } from '../../config/domainMeta';
import { useAdmin } from '../../store/AdminStore';
import type { Brand, PaymentMethod, VehicleInput } from '../../types/domain';
import { dayKeyOffset } from '../../utils/date';
import { formatMoney, monogram } from '../../utils/format';
import {
  buildTirePressure,
  validatePlate,
  validatePositiveNumber,
  validateVin,
} from '../../utils/validation';
import { FormField } from '../ui/FormField';
import { Sheet } from '../ui/Sheet';

interface TopUpSheetProps {
  open: boolean;
  onClose: () => void;
  memberId: string;
}

const TOPUP_PRESETS = [1000, 3000, 5000, 10000];
const TOPUP_METHODS: PaymentMethod[] = ['wechat', 'alipay', 'card'];

export function TopUpSheet({ open, onClose, memberId }: TopUpSheetProps) {
  const { state, topUp } = useAdmin();
  const { message } = App.useApp();
  const member = state.members.find((item) => item.id === memberId);
  const [amount, setAmount] = useState('3000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wechat');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setAmount('3000');
    setPaymentMethod('wechat');
    setError('');
  }, [open]);

  if (!member) return null;
  const numeric = Number(amount);
  const validAmount = Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : 0;
  const points = Math.floor(validAmount / 10);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 500000) {
      setError('请输入 1 – 500,000 元之间的储值金额');
      return;
    }
    const result = topUp(memberId, numeric, paymentMethod);
    if (!result.ok) {
      setError(result.error ?? '储值失败');
      return;
    }
    message.success(`已为 ${member.name} 储值 ${formatMoney(Math.round(numeric))}，当前余额 ${formatMoney(member.balance + Math.round(numeric))}`);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="会员储值"
      kicker="TOP UP · 余额充值"
      subtitle="储值实时到账会员余额，可用于套餐开单抵扣；每消费 / 储值 ¥10 积 1 分。"
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" form="topup-form" className="btn btn--primary">
            确认储值 · {formatMoney(validAmount)}
          </button>
        </>
      }
    >
      <form id="topup-form" className="sheet-form" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="form-error-banner" role="alert">
            <AlertCircle size={17} strokeWidth={2} aria-hidden="true" /> <span>{error}</span>
          </div>
        ) : null}

        <div className="member-inline-card">
          <span className="avatar avatar--md avatar--ink">{monogram(member.name)}</span>
          <div>
            <strong>{member.name}</strong>
            <span>{member.phone}</span>
          </div>
          <div className="member-inline-card__balance">
            <span>当前余额</span>
            <strong className="num">{formatMoney(member.balance)}</strong>
          </div>
        </div>

        <div className="form-section form-section--first">
          <div className="form-section__head">
            <span className="eyebrow mono">AMOUNT · 储值金额</span>
            <h3>选择或输入金额</h3>
          </div>
          <div className="chip-row chip-row--wrap" role="group" aria-label="储值金额快捷选择">
            {TOPUP_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`filter-chip ${numeric === preset ? 'is-active' : ''}`}
                onClick={() => {
                  setAmount(String(preset));
                  setError('');
                }}
              >
                {formatMoney(preset)}
              </button>
            ))}
          </div>
          <FormField label="自定义金额（元）" htmlFor="topup-amount" required hint="单笔最高 500,000 元">
            <div className="input-affix">
              <span className="input-affix__prefix">¥</span>
              <input
                id="topup-amount"
                className="input input--affix"
                type="number"
                inputMode="numeric"
                min={1}
                max={500000}
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError('');
                }}
                autoFocus
              />
            </div>
          </FormField>
        </div>

        <div className="form-section">
          <div className="form-section__head">
            <span className="eyebrow mono">PAYMENT · 收款</span>
            <h3>收款方式</h3>
          </div>
          <div className="choice-grid choice-grid--payment" role="radiogroup" aria-label="储值收款方式">
            {TOPUP_METHODS.map((method) => {
              const selected = paymentMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`choice-card ${selected ? 'is-selected' : ''}`}
                  onClick={() => setPaymentMethod(method)}
                >
                  <span className="choice-card__title">{PAYMENT_METHODS[method].label}</span>
                  <span className="choice-card__meta mono">{PAYMENT_METHODS[method].en}</span>
                  {selected ? (
                    <span className="choice-card__check" aria-hidden="true">
                      <CheckCircle2 size={15} strokeWidth={2.2} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="order-summary">
          <dl className="order-summary__rows">
            <div>
              <dt>储值到账</dt>
              <dd className="num">{formatMoney(validAmount)}</dd>
            </div>
            <div>
              <dt>赠送积分</dt>
              <dd className="num">+{points}</dd>
            </div>
            <div className="order-summary__total">
              <dt>储值后余额</dt>
              <dd className="num">{formatMoney(member.balance + validAmount)}</dd>
            </div>
          </dl>
        </div>
      </form>
    </Sheet>
  );
}

interface AddVehicleSheetProps {
  open: boolean;
  onClose: () => void;
  memberId: string;
  onCreated?: (vehicleId: string) => void;
}

interface VehicleFormErrors {
  [key: string]: string | undefined;
}

export function AddVehicleSheet({ open, onClose, memberId, onCreated }: AddVehicleSheetProps) {
  const { state, addVehicle } = useAdmin();
  const { message } = App.useApp();
  const member = state.members.find((item) => item.id === memberId);

  const [brand, setBrand] = useState<Brand>('tesla');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2025');
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('');
  const [mileage, setMileage] = useState('0');
  const [vin, setVin] = useState('');
  const [nextServiceNote, setNextServiceNote] = useState('');
  const [soh, setSoh] = useState('98');
  const [range, setRange] = useState('450');
  const [software, setSoftware] = useState('2026.44.25');
  const [tirePressure, setTirePressure] = useState('2.9 / 2.9 / 2.9 / 2.9');
  const [tread, setTread] = useState('7.2');
  const [brake, setBrake] = useState('0.8');
  const [errors, setErrors] = useState<VehicleFormErrors>({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setBrand('tesla');
    setModel('');
    setYear('2025');
    setPlate('');
    setColor('');
    setMileage('0');
    setVin('');
    setNextServiceNote('');
    setSoh('98');
    setRange('450');
    setSoftware('2026.44.25');
    setTirePressure('2.9 / 2.9 / 2.9 / 2.9');
    setTread('7.2');
    setBrake('0.8');
    setErrors({});
    setFormError('');
  }, [open, memberId]);

  if (!member) return null;

  const clearError = (key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError('');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: VehicleFormErrors = {};
    if (!model.trim()) nextErrors.model = '请输入车型';
    const yearError = validatePositiveNumber(Number(year), '年份', { min: 1990, max: 2030, integer: true });
    if (yearError) nextErrors.year = yearError;
    const plateError = validatePlate(plate);
    if (plateError) nextErrors.plate = plateError;
    const mileageError = validatePositiveNumber(Number(mileage), '里程', { min: 0, max: 1000000 });
    if (mileageError) nextErrors.mileage = mileageError;
    const vinError = validateVin(vin, false);
    if (vinError) nextErrors.vin = vinError;

    if (brand === 'tesla') {
      const sohError = validatePositiveNumber(Number(soh), '电池健康度', { min: 0, max: 100 });
      if (sohError) nextErrors.soh = sohError;
      const rangeError = validatePositiveNumber(Number(range), '满电续航', { min: 50, max: 1200 });
      if (rangeError) nextErrors.range = rangeError;
      if (!software.trim()) nextErrors.software = '请输入车机版本';
      const parts = tirePressure.split(/[/,，\s]+/).filter(Boolean).map(Number);
      if (parts.length !== 4 || parts.some((item) => !Number.isFinite(item) || item < 1.5 || item > 4.0)) {
        nextErrors.tirePressure = '请填写 4 个胎压值（1.5–4.0 bar）';
      }
      const treadError = validatePositiveNumber(Number(tread), '轮胎花纹', { min: 0, max: 15 });
      if (treadError) nextErrors.tread = treadError;
      const brakeError = validatePositiveNumber(Number(brake), '刹车油含水率', { min: 0, max: 10 });
      if (brakeError) nextErrors.brake = brakeError;
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError('请先修正表单中标红的错误项');
      return;
    }

    const vehicle: VehicleInput = {
      brand,
      model: model.trim(),
      year: Number(year),
      plate,
      vin,
      color: color.trim(),
      mileage: Number(mileage),
      nextServiceDate: dayKeyOffset(new Date(), 30),
      nextServiceNote: nextServiceNote.trim() || '常规检查',
      ...(brand === 'tesla'
        ? {
            tesla: {
              batterySoh: Number(soh),
              rangeKm: Number(range),
              softwareVersion: software.trim(),
              tirePressure: buildTirePressure(tirePressure),
              tireTreadMm: Number(tread),
              brakeFluidMoisturePct: Number(brake),
            },
          }
        : {}),
    };
    const result = addVehicle(memberId, vehicle);
    if (!result.ok) {
      const errorText = result.error ?? '添加车辆失败';
      setFormError(errorText);
      if (errorText.includes('车牌')) nextErrors.plate = errorText;
      setErrors(nextErrors);
      return;
    }
    message.success(`已为 ${member.name} 添加车辆 ${model.trim()}`);
    onCreated?.(result.id ?? '');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="添加车辆"
      kicker="ADD VEHICLE · 车辆档案"
      subtitle={`为 ${member.name} 新增车辆档案；特斯拉车型可同步建立三电健康基线。`}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" form="add-vehicle-form" className="btn btn--primary">
            <Plus size={16} strokeWidth={2.2} aria-hidden="true" /> 保存车辆档案
          </button>
        </>
      }
    >
      <form id="add-vehicle-form" className="sheet-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div className="form-error-banner" role="alert">
            <AlertCircle size={17} strokeWidth={2} aria-hidden="true" /> <span>{formError}</span>
          </div>
        ) : null}
        <div className="form-field form-field--full">
          <span className="form-label" id="add-brand-label">
            车辆品牌 <span className="form-label__req" aria-hidden="true">*</span>
          </span>
          <div className="brand-pick-grid" role="radiogroup" aria-labelledby="add-brand-label">
            {BRAND_ORDER.map((item) => {
              const meta = BRANDS[item];
              const selected = brand === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`brand-pick ${selected ? 'is-selected' : ''}`}
                  style={{ '--brand-color': meta.color } as CSSProperties}
                  onClick={() => setBrand(item)}
                >
                  <span className="brand-pick__short mono">{meta.short}</span>
                  <span className="brand-pick__label">{meta.label}</span>
                  {selected ? (
                    <span className="brand-pick__check" aria-hidden="true">
                      <CheckCircle2 size={15} strokeWidth={2.2} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-grid form-grid--2">
          <FormField label="车型" htmlFor="add-vehicle-model" required error={errors.model} full>
            <input
              id="add-vehicle-model"
              className="input"
              value={model}
              onChange={(event) => {
                setModel(event.target.value);
                clearError('model');
              }}
              placeholder={brand === 'tesla' ? '如 Model 3 后轮驱动版' : '如 GLC 300 L 4MATIC'}
              autoFocus
              aria-invalid={Boolean(errors.model)}
            />
          </FormField>
          <FormField label="车牌号" htmlFor="add-vehicle-plate" required error={errors.plate}>
            <input
              id="add-vehicle-plate"
              className="input"
              value={plate}
              onChange={(event) => {
                setPlate(event.target.value.toUpperCase());
                clearError('plate');
              }}
              placeholder="如 京AD·88990"
              aria-invalid={Boolean(errors.plate)}
            />
          </FormField>
          <FormField label="年份" htmlFor="add-vehicle-year" required error={errors.year}>
            <input
              id="add-vehicle-year"
              className="input"
              type="number"
              inputMode="numeric"
              min={1990}
              max={2030}
              value={year}
              onChange={(event) => {
                setYear(event.target.value);
                clearError('year');
              }}
              aria-invalid={Boolean(errors.year)}
            />
          </FormField>
          <FormField label="颜色" htmlFor="add-vehicle-color">
            <input id="add-vehicle-color" className="input" value={color} onChange={(event) => setColor(event.target.value)} placeholder="如 珍珠白" />
          </FormField>
          <FormField label="当前里程（km）" htmlFor="add-vehicle-mileage" required error={errors.mileage}>
            <input
              id="add-vehicle-mileage"
              className="input"
              type="number"
              inputMode="numeric"
              min={0}
              value={mileage}
              onChange={(event) => {
                setMileage(event.target.value);
                clearError('mileage');
              }}
              aria-invalid={Boolean(errors.mileage)}
            />
          </FormField>
          <FormField label="车架号 VIN" htmlFor="add-vehicle-vin" error={errors.vin} hint="选填，17 位" full>
            <input
              id="add-vehicle-vin"
              className="input"
              value={vin}
              onChange={(event) => {
                setVin(event.target.value.toUpperCase());
                clearError('vin');
              }}
              placeholder="选填"
              aria-invalid={Boolean(errors.vin)}
            />
          </FormField>
          <FormField label="下次养护建议" htmlFor="add-vehicle-next" full>
            <input
              id="add-vehicle-next"
              className="input"
              value={nextServiceNote}
              onChange={(event) => setNextServiceNote(event.target.value)}
              placeholder="如 首年三电体检 / 机油机滤更换"
            />
          </FormField>
        </div>

        {brand === 'tesla' ? (
          <section className="form-section" aria-labelledby="add-tesla-title">
            <div className="form-section__head">
              <span className="eyebrow mono">TESLA HEALTH · 三电基线</span>
              <h3 id="add-tesla-title">特斯拉专项档案</h3>
            </div>
            <div className="form-grid form-grid--2">
              <FormField label="电池健康度 SOH（%）" htmlFor="add-tesla-soh" required error={errors.soh}>
                <input id="add-tesla-soh" className="input" type="number" step={0.1} value={soh} onChange={(event) => { setSoh(event.target.value); clearError('soh'); }} aria-invalid={Boolean(errors.soh)} />
              </FormField>
              <FormField label="表显满电续航（km）" htmlFor="add-tesla-range" required error={errors.range}>
                <input id="add-tesla-range" className="input" type="number" value={range} onChange={(event) => { setRange(event.target.value); clearError('range'); }} aria-invalid={Boolean(errors.range)} />
              </FormField>
              <FormField label="车机版本" htmlFor="add-tesla-software" required error={errors.software}>
                <input id="add-tesla-software" className="input num" value={software} onChange={(event) => { setSoftware(event.target.value); clearError('software'); }} aria-invalid={Boolean(errors.software)} />
              </FormField>
              <FormField label="四轮胎压（bar）" htmlFor="add-tesla-tires" required error={errors.tirePressure} hint="左前 / 右前 / 左后 / 右后">
                <input id="add-tesla-tires" className="input num" value={tirePressure} onChange={(event) => { setTirePressure(event.target.value); clearError('tirePressure'); }} aria-invalid={Boolean(errors.tirePressure)} />
              </FormField>
              <FormField label="轮胎花纹（mm）" htmlFor="add-tesla-tread" required error={errors.tread}>
                <input id="add-tesla-tread" className="input" type="number" step={0.1} value={tread} onChange={(event) => { setTread(event.target.value); clearError('tread'); }} aria-invalid={Boolean(errors.tread)} />
              </FormField>
              <FormField label="刹车油含水率（%）" htmlFor="add-tesla-brake" required error={errors.brake}>
                <input id="add-tesla-brake" className="input" type="number" step={0.1} value={brake} onChange={(event) => { setBrake(event.target.value); clearError('brake'); }} aria-invalid={Boolean(errors.brake)} />
              </FormField>
            </div>
          </section>
        ) : null}
      </form>
    </Sheet>
  );
}
