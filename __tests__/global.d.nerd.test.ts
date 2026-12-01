import { describe, expectTypeOf, it } from 'vitest';

// NOTE: types/global.d.ts declares ambient types inside `declare global { ... }` + `export {}`.
// These are globally available type names; they cannot be imported as module type aliases.
// Rule 4 ("import every type you reference") cannot be satisfied by module imports for ambient
// global declarations; we reference the global type names exactly as declared in the source.

describe('types/global.d.ts ambient type declarations', () => {
  it('SignInFormData: { email: string; password: string }', () => {
    // Source: type SignInFormData = { email: string; password: string; };
    expectTypeOf<SignInFormData>().toEqualTypeOf<{ email: string; password: string }>();
  });

  it('SignUpFormData: all required string fields', () => {
    // Source: fullName, email, password, country, investmentGoals, riskTolerance, preferredIndustry
    expectTypeOf<SignUpFormData>().toEqualTypeOf<{
      fullName: string;
      email: string;
      password: string;
      country: string;
      investmentGoals: string;
      riskTolerance: string;
      preferredIndustry: string;
    }>();
  });

  it('CountrySelectProps: name/label/required and control/error properties exist', () => {
    // Source: { name: string; label: string; control: Control; error?: FieldError; required?: boolean; }
    expectTypeOf<CountrySelectProps['name']>().toEqualTypeOf<string>();
    expectTypeOf<CountrySelectProps['label']>().toEqualTypeOf<string>();
    expectTypeOf<CountrySelectProps['required']>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<CountrySelectProps>().toHaveProperty('control');
    expectTypeOf<CountrySelectProps>().toHaveProperty('error');
  });

  it('FormInputProps: required and optional fields match source', () => {
    // Source: name,label,placeholder required; type?,register,error?,validation?,disabled?,value? optional/typed
    expectTypeOf<FormInputProps['name']>().toEqualTypeOf<string>();
    expectTypeOf<FormInputProps['label']>().toEqualTypeOf<string>();
    expectTypeOf<FormInputProps['placeholder']>().toEqualTypeOf<string>();
    expectTypeOf<FormInputProps['type']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<FormInputProps['disabled']>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<FormInputProps['value']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<FormInputProps>().toHaveProperty('register');
    expectTypeOf<FormInputProps>().toHaveProperty('error');
    expectTypeOf<FormInputProps>().toHaveProperty('validation');
  });

  it('Option: { value: string; label: string }', () => {
    // Source: type Option = { value: string; label: string; };
    expectTypeOf<Option>().toEqualTypeOf<{ value: string; label: string }>();
  });

  it('SelectFieldProps: readonly Option[] options and key fields', () => {
    // Source: options: readonly Option[]; required?: boolean
    expectTypeOf<SelectFieldProps['name']>().toEqualTypeOf<string>();
    expectTypeOf<SelectFieldProps['label']>().toEqualTypeOf<string>();
    expectTypeOf<SelectFieldProps['placeholder']>().toEqualTypeOf<string>();
    expectTypeOf<SelectFieldProps['options']>().toEqualTypeOf<readonly Option[]>();
    expectTypeOf<SelectFieldProps['required']>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<SelectFieldProps>().toHaveProperty('control');
    expectTypeOf<SelectFieldProps>().toHaveProperty('error');
  });

  it('FooterLinkProps: { text; linkText; href }', () => {
    // Source: type FooterLinkProps = { text: string; linkText: string; href: string; };
    expectTypeOf<FooterLinkProps>().toEqualTypeOf<{ text: string; linkText: string; href: string }>();
  });

  it('SearchCommandProps: source declares it twice - assert fields from both declarations', () => {
    // NOTE: source declares SearchCommandProps twice in declare global.
    // First:  { renderAs?: 'button'|'text'; label?: string; initialStocks: StockWithWatchlistStatus[]; }
    // Second: { open?: boolean; setOpen?: (open: boolean) => void; renderAs?: 'button'|'text'; buttonLabel?: string; buttonVariant?: 'primary'|'secondary'; className?: string; }
    // Duplicate type alias in same scope is a TS error in normal code; we assert properties present in source.
    expectTypeOf<SearchCommandProps>().toHaveProperty('renderAs');
    expectTypeOf<SearchCommandProps>().toHaveProperty('label');
    expectTypeOf<SearchCommandProps>().toHaveProperty('initialStocks');
    expectTypeOf<SearchCommandProps>().toHaveProperty('open');
    expectTypeOf<SearchCommandProps>().toHaveProperty('setOpen');
    expectTypeOf<SearchCommandProps>().toHaveProperty('buttonLabel');
    expectTypeOf<SearchCommandProps>().toHaveProperty('buttonVariant');
    expectTypeOf<SearchCommandProps>().toHaveProperty('className');
  });

  it('WelcomeEmailData: { email; name; intro }', () => {
    // Source: type WelcomeEmailData = { email: string; name: string; intro: string; };
    expectTypeOf<WelcomeEmailData>().toEqualTypeOf<{ email: string; name: string; intro: string }>();
  });

  it('User: { id; name; email }', () => {
    // Source: type User = { id: string; name: string; email: string; };
    expectTypeOf<User>().toEqualTypeOf<{ id: string; name: string; email: string }>();
  });

  it('Stock: { symbol; name; exchange; type }', () => {
    // Source: type Stock = { symbol: string; name: string; exchange: string; type: string; };
    expectTypeOf<Stock>().toEqualTypeOf<{ symbol: string; name: string; exchange: string; type: string }>();
  });

  it('StockWithWatchlistStatus: Stock & { isInWatchlist: boolean }', () => {
    // Source: type StockWithWatchlistStatus = Stock & { isInWatchlist: boolean; };
    expectTypeOf<StockWithWatchlistStatus>().toEqualTypeOf<Stock & { isInWatchlist: boolean }>();
  });

  it('FinnhubSearchResult: symbol, description, displaySymbol?, type', () => {
    // Source: { symbol: string; description: string; displaySymbol?: string; type: string; }
    expectTypeOf<FinnhubSearchResult>().toEqualTypeOf<{
      symbol: string;
      description: string;
      displaySymbol?: string;
      type: string;
    }>();
  });

  it('FinnhubSearchResponse: { count: number; result: FinnhubSearchResult[] }', () => {
    // Source: type FinnhubSearchResponse = { count: number; result: FinnhubSearchResult[]; };
    expectTypeOf<FinnhubSearchResponse>().toEqualTypeOf<{ count: number; result: FinnhubSearchResult[] }>();
  });

  it('StockDetailsPageProps: params Promise<{ symbol: string }>', () => {
    // Source: type StockDetailsPageProps = { params: Promise<{ symbol: string; }>; };
    expectTypeOf<StockDetailsPageProps>().toEqualTypeOf<{ params: Promise<{ symbol: string }> }>();
  });

  it('WatchlistButtonProps: required and optional fields', () => {
    // Source: symbol, company, isInWatchlist required; showTrashIcon?, type?, onWatchlistChange? optional
    expectTypeOf<WatchlistButtonProps['symbol']>().toEqualTypeOf<string>();
    expectTypeOf<WatchlistButtonProps['company']>().toEqualTypeOf<string>();
    expectTypeOf<WatchlistButtonProps['isInWatchlist']>().toEqualTypeOf<boolean>();
    expectTypeOf<WatchlistButtonProps['showTrashIcon']>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<WatchlistButtonProps['type']>().toEqualTypeOf<'button' | 'icon' | undefined>();
    expectTypeOf<WatchlistButtonProps['onWatchlistChange']>().toEqualTypeOf<
      ((symbol: string, isAdded: boolean) => void) | undefined
    >();
  });

  it('QuoteData: optional c and dp numbers', () => {
    // Source: type QuoteData = { c?: number; dp?: number; };
    expectTypeOf<QuoteData>().toEqualTypeOf<{ c?: number; dp?: number }>();
  });

  it('ProfileData: optional name and marketCapitalization', () => {
    // Source: type ProfileData = { name?: string; marketCapitalization?: number; };
    expectTypeOf<ProfileData>().toEqualTypeOf<{ name?: string; marketCapitalization?: number }>();
  });

  it('FinancialsData: optional metric record', () => {
    // Source: type FinancialsData = { metric?: { [key: string]: number }; };
    expectTypeOf<FinancialsData>().toEqualTypeOf<{ metric?: { [key: string]: number } }>();
  });

  it('SelectedStock: symbol, company, optional currentPrice', () => {
    // Source: type SelectedStock = { symbol: string; company: string; currentPrice?: number; };
    expectTypeOf<SelectedStock>().toEqualTypeOf<{ symbol: string; company: string; currentPrice?: number }>();
  });

  it('WatchlistTableProps: { watchlist: StockWithData[] }', () => {
    // Source: type WatchlistTableProps = { watchlist: StockWithData[]; };
    expectTypeOf<WatchlistTableProps>().toEqualTypeOf<{ watchlist: StockWithData[] }>();
  });

  it('StockWithData: required and optional fields match source', () => {
    // Source: userId,symbol,company,addedAt required; currentPrice,changePercent,priceFormatted,changeFormatted,marketCap,peRatio optional
    expectTypeOf<StockWithData['userId']>().toEqualTypeOf<string>();
    expectTypeOf<StockWithData['symbol']>().toEqualTypeOf<string>();
    expectTypeOf<StockWithData['company']>().toEqualTypeOf<string>();
    expectTypeOf<StockWithData['addedAt']>().toEqualTypeOf<Date>();
    expectTypeOf<StockWithData['currentPrice']>().toEqualTypeOf<number | undefined>();
    expectTypeOf<StockWithData['changePercent']>().toEqualTypeOf<number | undefined>();
    expectTypeOf<StockWithData['priceFormatted']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<StockWithData['changeFormatted']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<StockWithData['marketCap']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<StockWithData['peRatio']>().toEqualTypeOf<string | undefined>();
  });

  it('AlertsListProps: { alertData: Alert[] | undefined }', () => {
    // Source: type AlertsListProps = { alertData: Alert[] | undefined; };
    expectTypeOf<AlertsListProps>().toEqualTypeOf<{ alertData: Alert[] | undefined }>();
  });

  it('MarketNewsArticle: all required fields and optional image', () => {
    // Source: id,headline,summary,source,url,datetime,category,related required; image? optional
    expectTypeOf<MarketNewsArticle>().toEqualTypeOf<{
      id: number;
      headline: string;
      summary: string;
      source: string;
      url: string;
      datetime: number;
      category: string;
      related: string;
      image?: string;
    }>();
  });

  it('WatchlistNewsProps: { news?: MarketNewsArticle[] }', () => {
    // Source: type WatchlistNewsProps = { news?: MarketNewsArticle[]; };
    expectTypeOf<WatchlistNewsProps>().toEqualTypeOf<{ news?: MarketNewsArticle[] }>();
  });

  it('AlertData: symbol, company, alertName, alertType union, threshold', () => {
    // Source: alertType: 'upper' | 'lower'; threshold: string
    expectTypeOf<AlertData>().toEqualTypeOf<{
      symbol: string;
      company: string;
      alertName: string;
      alertType: 'upper' | 'lower';
      threshold: string;
    }>();
  });

  it('AlertModalProps: alertId?, alertData?, action?, open, setOpen', () => {
    // Source: alertId?: string; alertData?: AlertData; action?: string; open: boolean; setOpen: (open: boolean) => void;
    expectTypeOf<AlertModalProps['alertId']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<AlertModalProps['alertData']>().toEqualTypeOf<AlertData | undefined>();
    expectTypeOf<AlertModalProps['action']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<AlertModalProps['open']>().toEqualTypeOf<boolean>();
    expectTypeOf<AlertModalProps['setOpen']>().toEqualTypeOf<(open: boolean) => void>();
  });

  it('RawNewsArticle: id required, rest optional', () => {
    // Source: id: number; headline?,summary?,source?,url?,datetime?,image?,category?,related? optional
    expectTypeOf<RawNewsArticle>().toEqualTypeOf<{
      id: number;
      headline?: string;
      summary?: string;
      source?: string;
      url?: string;
      datetime?: number;
      image?: string;
      category?: string;
      related?: string;
    }>();
  });

  it('Alert: required fields and optional changePercent', () => {
    // Source: id,symbol,company,alertName,currentPrice,alertType,threshold required; changePercent? optional
    expectTypeOf<Alert>().toEqualTypeOf<{
      id: string;
      symbol: string;
      company: string;
      alertName: string;
      currentPrice: number;
      alertType: 'upper' | 'lower';
      threshold: number;
      changePercent?: number;
    }>();
  });
});
