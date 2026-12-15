export interface DateInputLabels {
    openCalendar: string;
    calendarTitle: string;
    previousMonth: string;
    nextMonth: string;
    chooseMonth: string;
    chooseYear: string;
    today: string;
    clear: string;
    close: string;
    invalidDate: string;
    incompleteDate: string;
    required: string;
    beforeMin: string;
    afterMax: string;
    disabledDate: string;
    formatHint?: string;
    showMonth?: string;
    noDates?: string;
}

type ResolvedLabels = Required<DateInputLabels>;

const en: ResolvedLabels = {
    openCalendar: 'Open calendar',
    calendarTitle: 'Choose a date',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    chooseMonth: 'Choose month',
    chooseYear: 'Choose year',
    today: 'Today',
    clear: 'Clear',
    close: 'Close',
    invalidDate: 'Enter a valid date.',
    incompleteDate: 'Enter the complete date.',
    required: 'Enter a date.',
    beforeMin: 'Enter a date on or after the minimum.',
    afterMax: 'Enter a date on or before the maximum.',
    disabledDate: 'This date is unavailable.',
    formatHint: 'Date format',
    showMonth: 'Show month',
    noDates: 'No dates are available.',
};

const nl: ResolvedLabels = {
    openCalendar: 'Kalender openen',
    calendarTitle: 'Kies een datum',
    previousMonth: 'Vorige maand',
    nextMonth: 'Volgende maand',
    chooseMonth: 'Kies een maand',
    chooseYear: 'Kies een jaar',
    today: 'Vandaag',
    clear: 'Wissen',
    close: 'Sluiten',
    invalidDate: 'Voer een geldige datum in.',
    incompleteDate: 'Voer de volledige datum in.',
    required: 'Voer een datum in.',
    beforeMin: 'Voer een datum op of na de vroegste datum in.',
    afterMax: 'Voer een datum op of voor de laatste datum in.',
    disabledDate: 'Deze datum is niet beschikbaar.',
    formatHint: 'Datumformaat',
    showMonth: 'Maand tonen',
    noDates: 'Er zijn geen datums beschikbaar.',
};

const pt: ResolvedLabels = {
    openCalendar: 'Abrir calendário',
    calendarTitle: 'Escolha uma data',
    previousMonth: 'Mês anterior',
    nextMonth: 'Próximo mês',
    chooseMonth: 'Escolha o mês',
    chooseYear: 'Escolha o ano',
    today: 'Hoje',
    clear: 'Limpar',
    close: 'Fechar',
    invalidDate: 'Digite uma data válida.',
    incompleteDate: 'Digite a data completa.',
    required: 'Digite uma data.',
    beforeMin: 'Digite uma data igual ou posterior à data mínima.',
    afterMax: 'Digite uma data igual ou anterior à data máxima.',
    disabledDate: 'Esta data não está disponível.',
    formatHint: 'Formato da data',
    showMonth: 'Mostrar mês',
    noDates: 'Não há datas disponíveis.',
};

export function dateInputLabels(
    locale: string,
    labels?: Partial<DateInputLabels>,
): ResolvedLabels {
    const language = new Intl.Locale(locale).language;
    return {
        ...(language === 'nl' ? nl : language === 'pt' ? pt : en),
        ...labels,
    };
}
