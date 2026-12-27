import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { App } from 'antd';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  BRAND_ORDER,
  BRANDS,
  DEFAULT_CHECKLISTS,
  PACKAGE_CATEGORIES,
  PACKAGE_CATEGORY_ORDER,
} from '../../config/domainMeta';
import { useAdmin } from '../../store/AdminStore';
import type { Brand, PackageCategory, PackageInput } from '../../types/domain';
import { parseLines } from '../../utils/validation';
import { FormField, SelectWrap, Switch } from '../ui/FormField';
import { Sheet } from '../ui/Sheet';

interface PackageFormSheetProps {
  open: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  packageId?: string;
  onCreated?: (packageId: string, category: PackageCategory) => void;
}

interface PackageErrors {
  [key: string]: string | undefined;
}

export function PackageFormSheet({ open, onClose, mode, packageId, onCreated }: PackageFormSheetProps) {
  const { state, createPackage, updatePackage } = useAdmin();
  const { message } = App.useApp();
  const editing = state.packages.find((pkg) => pkg.id === packageId);

  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<PackageCategory>('tesla_health');
  const [brands, setBrands] = useState<Brand[]>(['tesla']);
  const [price, setPrice] = useState('299');
  const [originalPrice, setOriginalPrice] = useState('399');
  const [tag, setTag] = useState('');
  const [validDays, setValidDays] = useState('30');
  const [itemsText, setItemsText] = useState('');
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<PackageErrors>({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError('');
    if (mode === 'edit' && editing) {
      setName(editing.name);
      setSubtitle(editing.subtitle);
      setCategory(editing.category);
      setBrands(editing.brands);
      setPrice(String(editing.price));
      setOriginalPrice(String(editing.originalPrice));
      setTag(editing.tag ?? '');
      setValidDays(editing.validDays ? String(editing.validDays) : '');
      setItemsText(editing.items.join('\n'));
      setActive(editing.active);
      return;
    }
    setName('');
    setSubtitle('');
    setCategory('tesla_health');
    setBrands(['tesla']);
    setPrice('299');
    setOriginalPrice('399');
    setTag('');
    setValidDays('30');
    setItemsText('热泵数据流读取\n八通阀动作测试\n冷却液冰点检测');
    setActive(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, packageId]);

  const toggleBrand = (brand: Brand) => {
    setBrands((current) =>
      current.includes(brand) ? current.filter((item) => item !== brand) : [...current, brand],
    );
    setErrors((current) => ({ ...current, brands: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: PackageErrors = {};
    if (!name.trim()) nextErrors.name = '请输入套餐名称';
    if (!subtitle.trim()) nextErrors.subtitle = '请输入副标题，概括套餐价值';
    if (brands.length === 0) nextErrors.brands = '至少选择一个适用品牌';
    const priceNumber = Number(price);
    const originalNumber = Number(originalPrice);
    if (!Number.isFinite(priceNumber) || priceNumber < 0) nextErrors.price = '请输入正确的套餐价';
    if (!Number.isFinite(originalNumber) || originalNumber < 0) {
      nextErrors.originalPrice = '请输入正确的原价';
    } else if (Number.isFinite(priceNumber) && originalNumber < priceNumber) {
      nextErrors.originalPrice = '原价不能低于套餐价';
    }
    if (validDays.trim()) {
      const days = Number(validDays);
      if (!Number.isFinite(days) || days < 1 || days > 3650) nextErrors.validDays = '有效期需在 1 – 3650 天之间';
    }
    const items = parseLines(itemsText);
    if (items.length === 0) nextErrors.items = '至少填写 1 项服务内容，每行一项';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError('请先修正表单中标红的错误项');
      return;
    }

    const input: PackageInput = {
      name: name.trim(),
      subtitle: subtitle.trim(),
      category,
      brands,
      price: priceNumber,
      originalPrice: originalNumber,
      tag: tag.trim(),
      validDays: validDays.trim() ? Number(validDays) : undefined,
      items,
      active,
    };

    if (mode === 'edit') {
      if (!packageId || !editing) {
        setFormError('未找到要编辑的套餐');
        return;
      }
      const changes: Partial<PackageInput> = { ...input };
      if (category !== editing.category) {
        changes.checklist = DEFAULT_CHECKLISTS[category];
      }
      const result = updatePackage(packageId, changes);
      if (!result.ok) {
        setFormError(result.error ?? '保存失败');
        return;
      }
      message.success('套餐已更新');
      onClose();
      return;
    }

    const result = createPackage(input);
    if (!result.ok) {
      setFormError(result.error ?? '创建失败');
      return;
    }
    message.success(`新套餐已上架 · ${name.trim()}`);
    onCreated?.(result.id ?? '', category);
    onClose();
  };

  const formId = `package-form-${mode}`;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={mode === 'create' ? '新建套餐' : '编辑套餐'}
      kicker={mode === 'create' ? 'NEW PACKAGE · 套餐上架' : 'EDIT PACKAGE · 套餐维护'}
      subtitle={
        mode === 'create'
          ? '创建新的养护产品；保存后立即出现在套餐中心，可售卡开单。'
          : '修改价格与内容仅影响新开单，历史工单保留成交时快照。'
      }
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" form={formId} className="btn btn--primary">
            {mode === 'create' ? '保存并上架' : '保存修改'}
          </button>
        </>
      }
    >
      <form id={formId} className="sheet-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div className="form-error-banner" role="alert">
            <AlertCircle size={17} strokeWidth={2} aria-hidden="true" /> <span>{formError}</span>
          </div>
        ) : null}

        <section className="form-section form-section--first" aria-labelledby="pkg-base-title">
          <div className="form-section__head">
            <span className="eyebrow mono">01 · BASICS</span>
            <h3 id="pkg-base-title">套餐基础信息</h3>
          </div>
          <div className="form-grid form-grid--2">
            <FormField label="套餐名称" htmlFor="pkg-name" required error={errors.name} full>
              <input
                id="pkg-name"
                className="input"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((current) => ({ ...current, name: undefined }));
                }}
                placeholder="如 特斯拉 · 冬季热管理特检"
                aria-invalid={Boolean(errors.name)}
                autoFocus
              />
            </FormField>
            <FormField label="副标题" htmlFor="pkg-subtitle" required error={errors.subtitle} full>
              <input
                id="pkg-subtitle"
                className="input"
                value={subtitle}
                onChange={(event) => {
                  setSubtitle(event.target.value);
                  setErrors((current) => ({ ...current, subtitle: undefined }));
                }}
                placeholder="一句话说明核心价值，如 热泵 / 八通阀 / 冷却液 / 暖风效率"
                aria-invalid={Boolean(errors.subtitle)}
              />
            </FormField>
            <FormField label="套餐分类" htmlFor="pkg-category" required>
              <SelectWrap>
                <select
                  id="pkg-category"
                  className="input select"
                  value={category}
                  onChange={(event) => setCategory(event.target.value as PackageCategory)}
                >
                  {PACKAGE_CATEGORY_ORDER.map((item) => (
                    <option key={item} value={item}>
                      {PACKAGE_CATEGORIES[item].label}
                    </option>
                  ))}
                </select>
              </SelectWrap>
            </FormField>
            <FormField label="有效期（天）" htmlFor="pkg-valid-days" error={errors.validDays} hint="留空表示长期有效">
              <input
                id="pkg-valid-days"
                className="input"
                type="number"
                inputMode="numeric"
                min={1}
                max={3650}
                value={validDays}
                onChange={(event) => {
                  setValidDays(event.target.value);
                  setErrors((current) => ({ ...current, validDays: undefined }));
                }}
                aria-invalid={Boolean(errors.validDays)}
              />
            </FormField>
            <div className="form-field form-field--full">
              <span className="form-label" id="pkg-brands-label">
                适用品牌 <span className="form-label__req" aria-hidden="true">*</span>
              </span>
              <div className="brand-pick-grid brand-pick-grid--multi" role="group" aria-labelledby="pkg-brands-label">
                {BRAND_ORDER.map((brand) => {
                  const meta = BRANDS[brand];
                  const selected = brands.includes(brand);
                  return (
                    <button
                      key={brand}
                      type="button"
                      aria-pressed={selected}
                      className={`brand-pick ${selected ? 'is-selected' : ''}`}
                      style={{ '--brand-color': meta.color } as CSSProperties}
                      onClick={() => toggleBrand(brand)}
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
              {errors.brands ? (
                <p className="field-error" role="alert">
                  {errors.brands}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <section className="form-section" aria-labelledby="pkg-price-title">
          <div className="form-section__head">
            <span className="eyebrow mono">02 · PRICING</span>
            <h3 id="pkg-price-title">价格与标签</h3>
          </div>
          <div className="form-grid form-grid--2">
            <FormField label="会员专享价（元）" htmlFor="pkg-price" required error={errors.price}>
              <div className="input-affix">
                <span className="input-affix__prefix">¥</span>
                <input
                  id="pkg-price"
                  className="input input--affix"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={price}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    setErrors((current) => ({ ...current, price: undefined }));
                  }}
                  aria-invalid={Boolean(errors.price)}
                />
              </div>
            </FormField>
            <FormField label="门店原价（元）" htmlFor="pkg-original" required error={errors.originalPrice}>
              <div className="input-affix">
                <span className="input-affix__prefix">¥</span>
                <input
                  id="pkg-original"
                  className="input input--affix"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={originalPrice}
                  onChange={(event) => {
                    setOriginalPrice(event.target.value);
                    setErrors((current) => ({ ...current, originalPrice: undefined }));
                  }}
                  aria-invalid={Boolean(errors.originalPrice)}
                />
              </div>
            </FormField>
            <FormField label="营销标签" htmlFor="pkg-tag" hint="如 冬季限定、王牌年卡">
              <input id="pkg-tag" className="input" value={tag} onChange={(event) => setTag(event.target.value)} placeholder="选填" />
            </FormField>
            <div className="form-field">
              <span className="form-label">上架状态</span>
              <div className="switch-row">
                <Switch checked={active} onChange={setActive} label="套餐上架状态" />
                <span>{active ? '立即上架，可售卡开单' : '暂不上架，保留在套餐中心'}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="form-section" aria-labelledby="pkg-items-title">
          <div className="form-section__head">
            <span className="eyebrow mono">03 · INCLUSIONS</span>
            <h3 id="pkg-items-title">服务内容</h3>
            <span className="form-section__hint">每行一项，客户端将按清单展示</span>
          </div>
          <FormField label="套餐包含项目" htmlFor="pkg-items" required error={errors.items} hint="建议 4–8 项，写清检测点、工艺与交付物">
            <textarea
              id="pkg-items"
              className="input textarea"
              rows={5}
              value={itemsText}
              onChange={(event) => {
                setItemsText(event.target.value);
                setErrors((current) => ({ ...current, items: undefined }));
              }}
              placeholder={'每行一项服务内容\n例如：热泵数据流读取\n例如：八通阀动作测试'}
              aria-invalid={Boolean(errors.items)}
            />
          </FormField>
        </section>
      </form>
    </Sheet>
  );
}
