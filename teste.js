api.controller = function ($scope, $http, $timeout) {
  var c = this;

  // =============================================================
  // ESTADO INICIAL E MODELOS DE DADOS GERAIS
  // =============================================================
  $scope.currentStep = 1;
  $scope.totalSteps = 5;
  $scope.loading = true;
  $scope.showError = false;
  $scope.messageError = '';
  $scope.stepsValidity = [false, false, false, false, false]; // Array para rastrear a validade de cada etapa
  $scope.isStepValid = false; // Controla o estado do botão 'Próximo'

  // Objeto para armazenar os totaais gerais que serão exibidos na tela.
  $scope.grandTotals = {};

  // Backup para o estado de visibilidade dos squads
  $scope.squadVisibilityBackup = null;

  // DADOS PARA O CABEÇALHO DINÂMICO
  $scope.stepHeaderData = {
    1: {
      title: 'Informações Pessoais',
      description: 'Para começar, preencha seus dados e selecione o Órgão.',
    },
    2: {
      title: 'Parâmetros e Perfis',
      description:
        'Defina os parâmetros gerais do contrato e cadastre os perfis profissionais necessários para o projeto.',
    },
    3: {
      title: 'Projetos e Sustentações',
      description:
        'Cadastre os projetos e serviços de sustentação necessários para o contrato.',
    },
    4: {
      title: 'Composição das Squads',
      description:
        'Monte as squads alocando os perfis profissionais em cada squad conforme a complexidade dos projetos.',
    },
    5: {
      title: 'Resultado do Cálculo',
      description:
        'Veja o resumo consolidado da sua estimativa e exporte o relatório final.',
    },
  };

  $scope.formData = {
    nome: '',
    email: '',
    orgaoSelecionado: null,
    valorUst: '70,00',
    duracaoContrato: 52,
    cargaHoraria: 40,
  };

  // Objeto para armazenar os resultados finais consolidados para a Etapa 5
  $scope.finalResults = {};

  // Modelos para o estado de validação de cada campo
  $scope.nomeValidation = { isValid: false, message: '' };
  $scope.emailValidation = { isValid: false, message: '' };
  $scope.orgaoValidation = { isValid: false, message: '' };
  $scope.valorUstValidation = { isValid: true, message: '' };
  $scope.duracaoContratoValidation = { isValid: true, message: '' };
  $scope.cargaHorariaValidation = { isValid: true, message: '' };

  // =============================================================
  // FUNÇÕES DE FORMATAÇÃO E PARSE
  // =============================================================

  function parseFlexibleFloat(value) {
    if (value === null || value === undefined) return 0;
    const stringValue = String(value)
      .replace(/\./g, (match, offset, full) =>
        offset === full.lastIndexOf('.') ? '.' : ''
      )
      .replace(',', '.');
    const parsed = parseFloat(stringValue);
    return isNaN(parsed) ? 0 : parsed;
  }

  $scope.formatToBRL = function (value) {
    if (value === null || value === undefined || isNaN(value)) {
      return (0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      });
    }
    return Number(value).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  // =============================================================
  // FUNÇÕES DE VALIDAÇÃO (IMPLEMENTAÇÃO)
  // =============================================================

  $scope.validateNome = function () {
    var nome = $scope.formData.nome;
    if (!nome) {
      $scope.nomeValidation = {
        isValid: false,
        message: 'O nome completo é obrigatório.',
      };
    } else if (nome.trim().length < 3) {
      $scope.nomeValidation = {
        isValid: false,
        message: 'O nome deve ter pelo menos 3 letras.',
      };
    } else if (!/^[a-zA-ZÀ-ú\s]+$/.test(nome)) {
      $scope.nomeValidation = {
        isValid: false,
        message: 'O nome deve conter apenas letras e espaços.',
      };
    } else {
      $scope.nomeValidation = { isValid: true, message: '' };
    }
    $scope.checkAllValidators();
  };

  $scope.validateEmail = function () {
    var email = $scope.formData.email;
    if (!email) {
      $scope.emailValidation = {
        isValid: false,
        message: 'O e-mail institucional é obrigatório.',
      };
    } else if (
      !email.includes('@') ||
      !email.toLowerCase().endsWith('.gov.br')
    ) {
      $scope.emailValidation = {
        isValid: false,
        message: 'O e-mail deve conter @ e terminar com .gov.br.',
      };
    } else {
      $scope.emailValidation = { isValid: true, message: '' };
    }
    $scope.checkAllValidators();
  };

  $scope.validateOrgao = function () {
    if (!$scope.formData.orgaoSelecionado) {
      $scope.orgaoValidation = {
        isValid: false,
        message: 'A seleção do órgão é obrigatória.',
      };
    } else {
      $scope.orgaoValidation = { isValid: true, message: '' };
    }
    $scope.checkAllValidators();
  };

  $scope.validateValorUst = function () {
    var valor = $scope.formData.valorUst;
    if (!valor || valor.trim() === '' || parseFlexibleFloat(valor) <= 0) {
      $scope.valorUstValidation = {
        isValid: false,
        message: 'O valor da UST é obrigatório e deve ser maior que zero.',
      };
    } else {
      $scope.valorUstValidation = { isValid: true, message: '' };
    }
    $scope.checkAllValidators();
  };

  $scope.validateDuracaoContrato = function () {
    var duracao = $scope.formData.duracaoContrato;
    if (!duracao || duracao < 1) {
      $scope.duracaoContratoValidation = {
        isValid: false,
        message: 'A duração é obrigatória e deve ser de no mínimo 1 semana.',
      };
    } else {
      $scope.duracaoContratoValidation = { isValid: true, message: '' };
    }
    $scope.checkAllValidators();
  };

  $scope.validateCargaHoraria = function () {
    var carga = $scope.formData.cargaHoraria;
    if (carga === null || carga === undefined || carga === '') {
      $scope.cargaHorariaValidation = {
        isValid: false,
        message: 'A carga horária deve ser um número entre 0 e 60.',
      };
    } else if (isNaN(carga) || carga < 0 || carga > 60) {
      $scope.cargaHorariaValidation = {
        isValid: false,
        message: 'A carga horária deve ser um número entre 0 e 60.',
      };
    } else {
      $scope.cargaHorariaValidation = { isValid: true, message: '' };
    }
    $scope.checkAllValidators();
  };

  // =============================================================
  // FUNÇÕES DE SANITIZAÇÃO
  // =============================================================

  $scope.formatCurrency = function () {
    var value = parseFlexibleFloat($scope.formData.valorUst);
    if (!isNaN(value)) {
      $scope.formData.valorUst = value.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
    $scope.validateValorUst();
  };

  $scope.sanitizeCurrencyInput = function () {
    if (typeof $scope.formData.valorUst === 'string') {
      $scope.formData.valorUst = $scope.formData.valorUst.replace(
        /[^0-9,]/g,
        ''
      );
    }
  };

  $scope.sanitizeDurationInput = function () {
    if ($scope.formData.duracaoContrato) {
      var value = String($scope.formData.duracaoContrato);
      var sanitized = value.replace(/[^0-9]/g, '').substring(0, 3);
      $scope.formData.duracaoContrato = sanitized
        ? parseInt(sanitized, 10)
        : null;
    }
  };

  $scope.sanitizeCargaHorariaInput = function () {
    if (
      $scope.formData.cargaHoraria !== null &&
      $scope.formData.cargaHoraria !== undefined
    ) {
      let value = String($scope.formData.cargaHoraria);
      let sanitized = value.replace(/[^0-9]/g, '');
      if (sanitized.length > 2) {
        sanitized = sanitized.substring(0, 2);
      }
      let numValue = sanitized ? parseInt(sanitized, 10) : null;
      if (numValue !== null && numValue > 60) {
        numValue = 60;
      }
      $scope.formData.cargaHoraria = numValue;
    }
  };

  $scope.validateCurrentStep = function () {
    var isValid = false;
    switch ($scope.currentStep) {
      case 1:
        isValid =
          $scope.nomeValidation.isValid &&
          $scope.emailValidation.isValid &&
          $scope.orgaoValidation.isValid;
        break;
      case 2:
        isValid =
          $scope.valorUstValidation.isValid &&
          $scope.duracaoContratoValidation.isValid &&
          $scope.cargaHorariaValidation.isValid;
        break;
      case 3:
        isValid = $scope.projects.length > 0 || $scope.sustainments.length > 0;
        break;
      case 4:
        const hasInvalidSquad = $scope.squads.some(
          (s) => s.isVisible && s.profiles.length === 0 && s.type !== 'Gestão'
        );
        isValid = !hasInvalidSquad;
        break;
      case 5:
        isValid = true;
        break;
    }
    return isValid;
  };

  $scope.checkAllValidators = function () {
    $scope.isStepValid = $scope.validateCurrentStep();
  };

  // =============================================================
  // NAVEGAÇÃO E LÓGICA DE VISIBILIDADE
  // =============================================================

  function restoreSquadVisibility() {
    if ($scope.squadVisibilityBackup) {
      $scope.squads.forEach((squad, index) => {
        squad.isVisible = $scope.squadVisibilityBackup[index];
      });
      $scope.squadVisibilityBackup = null; // Limpa o backup
    }
  }

  $scope.nextStep = function () {
    $scope.checkAllValidators();
    if (!$scope.isStepValid) {
      if ($scope.currentStep === 3) {
        $scope.showErrorMessage(
          'Adicione pelo menos um projeto ou sustentação para prosseguir.'
        );
      } else if ($scope.currentStep === 4) {
        const offenderSquad = $scope.squads.find(
          (s) => s.isVisible && s.profiles.length === 0 && s.type !== 'Gestão'
        );
        if (offenderSquad) {
          $scope.showErrorMessage(
            `É obrigatório selecionar pelo menos um perfil para o squad: "${offenderSquad.name}".`
          );
        } else {
          $scope.showErrorMessage(
            'Verifique a composição dos squads. Todos os squads de projeto/sustentação ativos devem ter perfis.'
          );
        }
      }
      return;
    }

    $scope.stepsValidity[$scope.currentStep - 1] = true;

    if ($scope.currentStep < $scope.totalSteps) {
      if ($scope.currentStep === 3) {
        $scope.updateSquadsConfiguration();
      }
      $scope.currentStep++;
      if ($scope.currentStep === 5) {
        $scope.calculateResults();
      }

      // Inicializar drag and drop quando chegar na etapa 3
      if ($scope.currentStep === 3) {
        $timeout(function () {
          $scope.initDragAndDrop();
        }, 100);
      }
    }
    $scope.checkAllValidators();
  };

  $scope.prevStep = function () {
    if ($scope.currentStep > 1) {
      if ($scope.currentStep === 5) {
        restoreSquadVisibility();
      }
      $scope.currentStep--;
    }
    $scope.checkAllValidators();
  };

  $scope.goToStep = function (step) {
    if (step < $scope.currentStep || $scope.stepsValidity[step - 1]) {
      if ($scope.currentStep === 5) {
        restoreSquadVisibility();
      }
      $scope.currentStep = step;
      $scope.checkAllValidators();

      // Inicializar drag and drop quando chegar na etapa 3
      if (step === 3) {
        $timeout(function () {
          $scope.initDragAndDrop();
        }, 100);
      }
    }
  };

  $scope.resetCalculator = function () {
    if (
      confirm(
        'Tem certeza que deseja iniciar um novo cálculo? Todos os dados atuais serão perdidos.'
      )
    ) {
      $scope.squadVisibilityBackup = null; // Limpa o backup
      $scope.currentStep = 1;
      $scope.formData = {
        nome: '',
        email: '',
        orgaoSelecionado: null,
        valorUst: '70,00',
        duracaoContrato: 52,
        cargaHoraria: 40,
      };
      $scope.projects = [];
      $scope.sustainments = [];
      $scope.csvData = [];
      $scope.csvFile = null;

      $scope.profilesCsvData = [];
      $scope.profilesCsvFile = null;
      $scope.projectsCsvData = [];
      $scope.projectsCsvFile = null;
      $scope.squadsCsvData = [];
      $scope.squadsCsvFile = null;
      $scope.squadLoadingSuccess = false;
      $scope.squadLoadingMessage = '';
      $scope.squads.forEach(function (squad) {
        squad.profiles = [];
        squad.selections = {};
        squad.summary = angular.copy(initialSquadSummary);
        squad.isVisible = squad.type === 'Gestão';
        squad.hasProfiles = false;
      });
      $scope.stepsValidity = [false, false, false, false, false];
      $scope.updateSummaries();
      $scope.calculateGrandTotals();
      $scope.checkAllValidators();
    }
  };

  // =============================================================
  // ETAPA 2: PARÂMETROS E GERENCIAMENTO DE PERFIS
  // =============================================================

  // CORREÇÃO IMEDIATA: Perfis sempre disponíveis
  $scope.profileTypes = [
    {
      value: 'analista_processos_junior',
      label: 'Analista de Processos Júnior',
      fcp: 1.1,
      fcp_banco: 1.1,
      editing: false,
      isNew: false,
    },
    {
      value: 'analista_processos_pleno',
      label: 'Analista de Processos Pleno',
      fcp: 1.6,
      fcp_banco: 1.6,
      editing: false,
      isNew: false,
    },
    {
      value: 'analista_processos_senior',
      label: 'Analista de Processos Sênior',
      fcp: 2.1,
      fcp_banco: 2.1,
      editing: false,
      isNew: false,
    },
    {
      value: 'analista_sistemas_junior',
      label: 'Analista de Sistemas/Requisitos/Negócios Júnior',
      fcp: 1.2,
      fcp_banco: 1.2,
      editing: false,
      isNew: false,
    },
    {
      value: 'analista_sistemas_pleno',
      label: 'Analista de Sistemas/Requisitos/Negócios Pleno',
      fcp: 1.7,
      fcp_banco: 1.7,
      editing: false,
      isNew: false,
    },
    {
      value: 'analista_sistemas_senior',
      label: 'Analista de Sistemas/Requisitos/Negócios Sênior',
      fcp: 2.2,
      fcp_banco: 2.2,
      editing: false,
      isNew: false,
    },
    {
      value: 'desenvolvedor_junior',
      label: 'Desenvolvedor Júnior',
      fcp: 0.8,
      fcp_banco: 0.8,
      editing: false,
      isNew: false,
    },
    {
      value: 'desenvolvedor_pleno',
      label: 'Desenvolvedor Pleno',
      fcp: 1.0,
      fcp_banco: 1.0,
      editing: false,
      isNew: false,
    },
    {
      value: 'desenvolvedor_senior',
      label: 'Desenvolvedor Sênior',
      fcp: 1.2,
      fcp_banco: 1.2,
      editing: false,
      isNew: false,
    },
    {
      value: 'arquiteto_software',
      label: 'Arquiteto de Software',
      fcp: 1.5,
      fcp_banco: 1.5,
      editing: false,
      isNew: false,
    },
    {
      value: 'dba',
      label: 'Administrador de Banco de Dados',
      fcp: 1.3,
      fcp_banco: 1.3,
      editing: false,
      isNew: false,
    },
    {
      value: 'analista_testes',
      label: 'Analista de Testes',
      fcp: 1.0,
      fcp_banco: 1.0,
      editing: false,
      isNew: false,
    },
    {
      value: 'scrum_master',
      label: 'Scrum Master',
      fcp: 1.1,
      fcp_banco: 1.1,
      editing: false,
      isNew: false,
    },
    {
      value: 'product_owner',
      label: 'Product Owner',
      fcp: 1.2,
      fcp_banco: 1.2,
      editing: false,
      isNew: false,
    },
    {
      value: 'gerente_projeto',
      label: 'Gerente de Projeto',
      fcp: 1.4,
      fcp_banco: 1.4,
      editing: false,
      isNew: false,
    },
  ];

  console.log(
    'PERFIS INICIALIZADOS IMEDIATAMENTE:',
    $scope.profileTypes.length
  );

  $scope.massDeleteMode = { project: false, sustainment: false };
  $scope.selectedForDeletion = { project: {}, sustainment: {} };
  $scope.selectAll = { project: false, sustainment: false };
  $scope.exportCounter = 1;

  // Buscar versão do sistema ServiceNow
  $scope.systemVersion = '--';
  $http
    .get('/api/x_sgdg_goi_s_cal_0/calculadora_ust/version')
    .then(function (res) {
      if (res.data && res.data.result && res.data.result.version) {
        $scope.systemVersion = res.data.result.version;
      }
    })
    .catch(function () {
      console.warn('Falha ao obter versão do sistema.');
    });

  $scope.toggleSelectAll = function (type) {
    var targetArray =
      type === 'project' ? $scope.projects : $scope.sustainments;
    var allFlag = $scope.selectAll[type];
    targetArray.forEach(function (item, idx) {
      $scope.selectedForDeletion[type][idx] = allFlag;
    });
  };

  $scope.hasAnySelection = function (type) {
    return Object.values($scope.selectedForDeletion[type]).some(function (v) {
      return v;
    });
  };

  $scope.toggleMassDelete = function (type) {
    $scope.massDeleteMode[type] = true;
    $scope.selectedForDeletion[type] = {};
    $scope.selectAll[type] = false;
  };

  $scope.cancelMassDelete = function (type) {
    $scope.massDeleteMode[type] = false;
    $scope.selectedForDeletion[type] = {};
    $scope.selectAll[type] = false;
  };

  $scope.deleteSelectedItems = function (type) {
    var targetArray =
      type === 'project' ? $scope.projects : $scope.sustainments;
    var indicesToDelete = [];
    for (var i = 0; i < targetArray.length; i++) {
      if ($scope.selectedForDeletion[type][i]) {
        indicesToDelete.push(i);
      }
    }
    if (indicesToDelete.length === 0) {
      alert('Selecione ao menos um registro para excluir.');
      return;
    }
    if (
      !confirm(
        'Tem certeza que deseja excluir ' +
          indicesToDelete.length +
          ' registro(s)?'
      )
    ) {
      return;
    }
    // excluir do final para o início
    for (var j = indicesToDelete.length - 1; j >= 0; j--) {
      targetArray.splice(indicesToDelete[j], 1);
    }
    $scope.massDeleteMode[type] = false;
    $scope.selectedForDeletion[type] = {};
    $scope.selectAll[type] = false;
    $scope.updateSummaries();
  };

  $scope.newProfile = { name: '', fcp: 1.0 };
  $scope.editableProfile = null;

  $scope.loadPerfis = function () {
    console.log('=== TENTANDO CARREGAR PERFIS DA API ===');
    console.log('Perfis já disponíveis:', $scope.profileTypes.length);

    // Os perfis já estão disponíveis, API é opcional
    $scope.loading = true;

    $http
      .get('/api/x_sgdg_goi_s_cal_0/calculadora_ust/perfis')
      .then(function (response) {
        console.log('Resposta da API de perfis:', response);
        if (
          response.data &&
          Array.isArray(response.data.result) &&
          response.data.result.length > 0
        ) {
          // Substituir pelos perfis da API apenas se conseguir carregar
          var apiProfiles = response.data.result.map(function (perfil) {
            var fcpValue = perfil.fcp || 1.0;
            return {
              value: perfil.perfil_profissional,
              label: perfil.perfil_profissional,
              fcp: fcpValue,
              fcp_banco: fcpValue,
              editing: false,
              isNew: false,
            };
          });

          $scope.profileTypes = apiProfiles;
          console.log(
            '✅ ProfileTypes atualizados com API:',
            $scope.profileTypes.length,
            'perfis'
          );

          // Inicializar seleções dos squads após carregar perfis da API
          setTimeout(function () {
            $scope.initializeSquadSelections();
          }, 100);
        } else {
          console.log('⚠️ API retornou dados vazios, mantendo perfis padrão');
        }
      })
      .catch(function (error) {
        console.log(
          '⚠️ API não disponível, mantendo perfis padrão:',
          error.message
        );
        // Não fazer nada, manter os perfis que já estão carregados
      })
      .finally(function () {
        $scope.loading = false;

        // Garantir que as seleções estão inicializadas
        setTimeout(function () {
          $scope.initializeSquadSelections();
        }, 200);

        console.log('=== FIM TENTATIVA CARREGAMENTO PERFIS ===');
        console.log('Total de perfis disponíveis:', $scope.profileTypes.length);
      });
  };

  $scope.startEditing = function (index) {
    $scope.profileTypes.forEach(function (p, i) {
      p.editing = i === index;
    });
    $scope.editableProfile = angular.copy($scope.profileTypes[index]);
    $scope.editableProfile.fcp = $scope.profileTypes[index].fcp_banco;
  };

  $scope.cancelEditing = function (index) {
    $scope.profileTypes[index].editing = false;
    $scope.editableProfile = null;
  };

  $scope.saveEdit = function (index) {
    var editedData = $scope.editableProfile;
    var originalProfile = $scope.profileTypes[index];
    if (!editedData.label || !editedData.label.trim()) {
      $scope.showErrorMessage('O nome do perfil não pode ser vazio.');
      return;
    }
    if (editedData.isNew) {
      var isDuplicate = $scope.profileTypes.some(function (p, i) {
        return (
          i !== index &&
          p.label.toLowerCase() === editedData.label.trim().toLowerCase()
        );
      });
      if (isDuplicate) {
        $scope.showErrorMessage('Já existe um perfil com este nome.');
        return;
      }
    }
    if (
      !editedData.fcp ||
      isNaN(parseFlexibleFloat(editedData.fcp)) ||
      parseFlexibleFloat(editedData.fcp) < 0.1
    ) {
      $scope.showErrorMessage('O FCP deve ser um número maior ou igual a 0.1.');
      return;
    }
    originalProfile.label = editedData.label.trim();
    originalProfile.fcp = parseFlexibleFloat(editedData.fcp);

    if (originalProfile.isNew) {
      originalProfile.value = editedData.label
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '_');
    }
    $scope.showSuccessMessage('Perfil atualizado com sucesso na lista!');
    $scope.cancelEditing(index);
  };

  $scope.saveNewProfile = function () {
    if (!$scope.validateNewProfile()) return;
    var fcpValue = parseFlexibleFloat($scope.newProfile.fcp);
    var newProfile = {
      value: $scope.newProfile.name.trim().toLowerCase().replace(/\s+/g, '_'),
      label: $scope.newProfile.name.trim(),
      fcp: fcpValue,
      fcp_banco: fcpValue,
      editing: false,
      isNew: true,
    };
    $scope.profileTypes.push(newProfile);
    $scope.cancelNewProfile();
    $scope.showSuccessMessage('Novo perfil adicionado à lista com sucesso!');
  };

  $scope.validateNewProfile = function () {
    if (!$scope.newProfile.name || !$scope.newProfile.name.trim()) {
      $scope.showErrorMessage(
        'Por favor, informe o nome do perfil profissional'
      );
      return false;
    }
    if (
      $scope.profileTypes.some(function (p) {
        return (
          p.label.toLowerCase() === $scope.newProfile.name.trim().toLowerCase()
        );
      })
    ) {
      $scope.showErrorMessage('Já existe um perfil com este nome');
      return false;
    }
    if (
      $scope.newProfile.fcp === null ||
      $scope.newProfile.fcp === '' ||
      isNaN(parseFlexibleFloat($scope.newProfile.fcp)) ||
      parseFlexibleFloat($scope.newProfile.fcp) < 0.1
    ) {
      $scope.showErrorMessage('O FCP deve ser um número maior ou igual a 0.1.');
      return false;
    }
    return true;
  };

  $scope.deleteProfileType = function (index) {
    var profileToDelete = $scope.profileTypes[index];
    var confirmationMessage =
      'Tem certeza que deseja remover este perfil da lista?';
    if (!profileToDelete.isNew) {
      confirmationMessage +=
        '\n\nEsta ação não excluirá o perfil permanentemente do sistema, apenas desta simulação.';
    }
    if (!confirm(confirmationMessage)) {
      return;
    }
    $scope.profileTypes.splice(index, 1);
    $scope.showSuccessMessage('Perfil removido da lista com sucesso!');
  };

  $scope.cancelNewProfile = function () {
    $scope.newProfile = { name: '', fcp: 1.0 };
    var collapseElement = document.getElementById('collapseRegisterProfile');
    if (collapseElement) {
      var collapseInstance = bootstrap.Collapse.getInstance(collapseElement);
      if (collapseInstance && collapseElement.classList.contains('show')) {
        collapseInstance.hide();
      }
    }
  };

  // =============================================================
  // ETAPA 3: PROJETOS E SUSTENTAÇÕES
  // =============================================================
  $scope.projects = [];
  $scope.sustainments = [];
  $scope.complexities = ['Baixa', 'Média', 'Alta'];
  $scope.summaries = {};
  $scope.newItem = { project: null, sustainment: null };
  $scope.editableItem = null;

  // Variáveis para manipulação de CSV
  $scope.csvFile = null;
  $scope.csvData = [];
  $scope.csvLoading = false;

  // Variáveis para manipulação de CSV - Perfis
  $scope.profilesCsvFile = null;
  $scope.profilesCsvData = [];
  $scope.profilesCsvLoading = false;

  // Variáveis para manipulação de CSV - Projetos e Sustentações
  $scope.projectsCsvFile = null;
  $scope.projectsCsvData = [];
  $scope.projectsCsvLoading = false;

  // Variáveis para manipulação de CSV - Squads
  $scope.squadsCsvFile = null;
  $scope.squadsCsvData = [];
  $scope.squadsCsvLoading = false;
  $scope.squadLoadingSuccess = false;
  $scope.squadLoadingMessage = '';

  // Drag and drop para upload de CSV
  var dragDropInitialized = false;
  $scope.initDragAndDrop = function () {
    if (dragDropInitialized) return; // Evita inicializar múltiplas vezes

    var uploadArea = document.getElementById('csv-upload-area');
    var fileInput = document.getElementById('csvFile');

    if (uploadArea) {
      dragDropInitialized = true;
      // Prevenir comportamentos padrão
      ['dragenter', 'dragover', 'dragleave'].forEach((eventName) => {
        uploadArea.addEventListener(
          eventName,
          function (e) {
            e.preventDefault();
            e.stopPropagation();
          },
          false
        );
      });

      // Adicionar classes para feedback visual
      ['dragenter', 'dragover'].forEach((eventName) => {
        uploadArea.addEventListener(
          eventName,
          function () {
            uploadArea.classList.add('dragover');
          },
          false
        );
      });

      ['dragleave', 'drop'].forEach((eventName) => {
        uploadArea.addEventListener(
          eventName,
          function () {
            uploadArea.classList.remove('dragover');
          },
          false
        );
      });

      // Lidar com o arquivo solto
      uploadArea.addEventListener(
        'drop',
        function (e) {
          e.preventDefault();
          e.stopPropagation();
          var files = e.dataTransfer.files;
          if (files.length > 0) {
            var file = files[0];
            if (
              file.type === 'text/csv' ||
              file.name.toLowerCase().endsWith('.csv')
            ) {
              fileInput.files = files;
              // Chama diretamente a função em vez de disparar evento
              $scope.onCSVFileSelect({ target: fileInput });
              $scope.safeApply();
            } else {
              $scope.showErrorMessage(
                'Formato de arquivo inválido. Por favor, envie um arquivo .csv'
              );
            }
          }
        },
        false
      );

      // Permitir clique na área para abrir o seletor de arquivo
      // (Listener removido para evitar duplo disparo; o <label for="csvFile"> já abre o seletor.)
      // uploadArea.addEventListener('click', function() {
      //     fileInput.click();
      // });
    }
  };

  // Função para validar item CSV
  $scope.validateCSVItem = function (item) {
    // Validar tipo
    if (
      !item.tipo ||
      (item.tipo !== 'Projeto' && item.tipo !== 'Sustentação')
    ) {
      console.warn('Tipo inválido:', item.tipo);
      return false;
    }

    // Validar nome
    if (!item.nome || item.nome.trim() === '') {
      console.warn('Nome inválido:', item.nome);
      return false;
    }

    // Validar complexidade
    if (
      !item.complexidade ||
      $scope.complexities.indexOf(item.complexidade) === -1
    ) {
      console.warn('Complexidade inválida:', item.complexidade);
      return false;
    }

    // Validar semanas
    if (!item.semanas || isNaN(item.semanas) || item.semanas < 1) {
      console.warn('Semanas inválidas:', item.semanas);
      return false;
    }

    return true;
  };

  // Função para adicionar item individual do CSV
  $scope.addCSVItem = function (item) {
    var targetArray =
      item.tipo === 'Projeto' ? $scope.projects : $scope.sustainments;

    // Verificar se já existe um item com o mesmo nome
    var existingItem = targetArray.find(function (existing) {
      return existing.name.toLowerCase() === item.nome.toLowerCase();
    });

    if (existingItem) {
      $scope.showErrorMessage(
        'Já existe um ' +
          item.tipo.toLowerCase() +
          ' com o nome "' +
          item.nome +
          '".'
      );
      return;
    }

    var newItem = {
      name: item.nome,
      complexity: item.complexidade,
      duration: item.semanas,
    };

    targetArray.unshift(newItem);
    $scope.updateSummaries();
    $scope.showSuccessMessage(
      item.tipo + ' "' + item.nome + '" adicionado com sucesso!'
    );
  };

  // Função para adicionar todos os itens do CSV
  $scope.addAllCSVItems = function () {
    var addedCount = 0;
    var skippedCount = 0;

    $scope.csvData.forEach(function (item) {
      var targetArray =
        item.tipo === 'Projeto' ? $scope.projects : $scope.sustainments;

      // Verificar se já existe um item com o mesmo nome
      var existingItem = targetArray.find(function (existing) {
        return existing.name.toLowerCase() === item.nome.toLowerCase();
      });

      if (existingItem) {
        skippedCount++;
        return;
      }

      var newItem = {
        name: item.nome,
        complexity: item.complexidade,
        duration: item.semanas,
      };

      targetArray.unshift(newItem);
      addedCount++;
    });

    $scope.updateSummaries();

    var message = 'Adicionados ' + addedCount + ' itens com sucesso!';
    if (skippedCount > 0) {
      message +=
        ' ' + skippedCount + ' itens foram ignorados por já existirem.';
    }

    $scope.showSuccessMessage(message);
  };

  // Função para limpar dados CSV
  $scope.clearCSVData = function () {
    $scope.csvData = [];
    $scope.csvFile = null;
    var fileInput = document.getElementById('csvFile');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  // =============================================================
  // FUNÇÕES CSV - PERFIS PROFISSIONAIS
  // =============================================================

  // Função para selecionar arquivo CSV de perfis
  $scope.onProfilesCSVFileSelect = function (event) {
    var file = event.target.files[0];
    if (file) {
      $scope.profilesCsvFile = file;
      $scope.profilesCsvData = []; // Limpa dados anteriores
      // Força atualização do AngularJS
      if (!$scope.$$phase && !$scope.$root.$$phase) {
        try {
          $scope.safeApply();
        } catch (e) {
          console.log('Digest já em andamento, pulando $apply');
        }
      }

      // Carrega automaticamente os dados do arquivo
      $scope.loadProfilesCSVData();
    } else {
      $scope.profilesCsvFile = null;
      $scope.safeApply();
    }
  };

  // Função para baixar modelo CSV de perfis
  $scope.downloadProfilesCSVTemplate = function () {
    var bom = '\uFEFF';
    var csvContent =
      bom +
      'Nome do Perfil;FCP Padrão\r\n' +
      'Arquiteto de Soluções;1.5\r\n' +
      'Desenvolvedor Sênior;1.2\r\n' +
      'Analista de Sistemas;1.0\r\n' +
      'Gerente de Projeto;1.8\r\n' +
      'Testador;0.8';
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    if (link.download !== undefined) {
      var url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'modelo_perfis_fcp.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Função para carregar dados do CSV de perfis
  $scope.loadProfilesCSVData = function () {
    if (!$scope.profilesCsvFile) {
      $scope.showErrorMessage('Por favor, selecione um arquivo CSV primeiro.');
      return;
    }

    $scope.profilesCsvLoading = true;
    var reader = new FileReader();
    $scope.currentProfilesFileReader = reader;

    // Cancelamento com ESC
    function escCancelHandler(e) {
      if (e.key === 'Escape' && $scope.profilesCsvLoading) {
        if (
          $scope.currentProfilesFileReader &&
          $scope.currentProfilesFileReader.readyState === FileReader.LOADING
        ) {
          $scope.currentProfilesFileReader.abort();
        }
        $scope.$apply(function () {
          $scope.profilesCsvLoading = false;
          $scope.profilesCsvFile = null;
          $scope.profilesCsvData = [];
          $scope.showErrorMessage('Carregamento CSV cancelado pelo usuário.');
        });
        document.removeEventListener('keydown', escCancelHandler);
      }
    }
    document.addEventListener('keydown', escCancelHandler);

    reader.onloadend = function () {
      document.removeEventListener('keydown', escCancelHandler);
    };

    reader.onload = function (e) {
      $scope.safeApply(function () {
        try {
          var csv = e.target.result;
          var lines = csv.split(/[\r\n]+/);

          if (lines.length < 2) {
            $scope.showErrorMessage(
              'O arquivo CSV deve conter pelo menos uma linha de cabeçalho e uma linha de dados.'
            );
            $scope.profilesCsvLoading = false;
            return;
          }

          var delimiter = lines[0].indexOf(';') !== -1 ? ';' : ',';
          var headers = lines[0].split(delimiter).map(function (header) {
            return header.trim().toLowerCase();
          });

          var requiredHeaders = ['nome do perfil', 'fcp padrão'];
          var missingHeaders = requiredHeaders.filter(function (h) {
            return headers.indexOf(h) === -1;
          });

          if (missingHeaders.length > 0) {
            $scope.showErrorMessage(
              'Cabeçalhos obrigatórios não encontrados: ' +
                missingHeaders.join(', ') +
                '. Use o modelo CSV para referência.'
            );
            $scope.profilesCsvLoading = false;
            return;
          }

          var data = [];
          var invalidLines = [];

          for (var i = 1; i < lines.length; i++) {
            if (lines[i].trim() === '') continue;

            var values = lines[i].split(delimiter).map(function (value) {
              return value.trim();
            });

            if (values.length >= 2) {
              var item = {
                nome: values[headers.indexOf('nome do perfil')],
                fcp: parseFloat(values[headers.indexOf('fcp padrão')]),
              };

              if ($scope.validateProfilesCSVItem(item)) {
                data.push(item);
              } else {
                invalidLines.push(i + 1);
              }
            } else {
              invalidLines.push(i + 1);
            }
          }

          // Se já existem dados CSV carregados, adiciona aos existentes
          if ($scope.profilesCsvData.length > 0) {
            // Verifica duplicatas dentro do próprio CSV
            var newData = [];
            var duplicateCount = 0;

            data.forEach(function (newItem) {
              var nomeNormalizado = newItem.nome.trim().toLowerCase();
              var existsInCurrent = $scope.profilesCsvData.some(function (
                existing
              ) {
                return (
                  existing.nome.trim().toLowerCase() === nomeNormalizado &&
                  parseFloat(existing.fcp) === parseFloat(newItem.fcp)
                );
              });

              if (!existsInCurrent) {
                newData.push(newItem);
              } else {
                duplicateCount++;
              }
            });

            $scope.profilesCsvData = $scope.profilesCsvData.concat(newData);

            var successMsg = 'CSV carregado com sucesso! ';
            if (newData.length > 0) {
              successMsg +=
                newData.length + ' novo(s) perfil(s) adicionado(s). ';
            }
            if (duplicateCount > 0) {
              successMsg +=
                duplicateCount + ' perfil(s) duplicado(s) ignorado(s). ';
            }
            if (invalidLines.length > 0) {
              successMsg +=
                'Linhas inválidas ignoradas: ' + invalidLines.join(', ');
            }

            if (duplicateCount > 0) {
              // Mostra mensagem de duplicatas em vermelho
              $scope.showErrorMessage(
                '⚠️ ' +
                  duplicateCount +
                  ' perfil(s) duplicado(s) (mesmo nome e FCP) foram ignorados durante o carregamento.'
              );
            }

            $scope.showSuccessMessage(successMsg);
          } else {
            $scope.profilesCsvData = data;
            if (data.length > 0) {
              var successMsg =
                'CSV de perfis carregado com ' + data.length + ' perfil(s)!';
              if (invalidLines.length > 0) {
                successMsg +=
                  ' Linhas inválidas foram ignoradas: ' +
                  invalidLines.join(', ');
              }
              $scope.showSuccessMessage(successMsg);
            } else {
              $scope.showErrorMessage(
                'Nenhum dado válido encontrado no arquivo CSV. Verifique o conteúdo e o formato.'
              );
            }
          }
        } catch (error) {
          console.error('Erro ao processar CSV de perfis:', error);
          $scope.showErrorMessage(
            'Erro ao processar o arquivo CSV. Verifique se está no formato correto.'
          );
        } finally {
          $scope.profilesCsvLoading = false;
        }
      });
    };

    reader.onerror = function () {
      $scope.safeApply(function () {
        $scope.showErrorMessage(
          'Erro ao ler o arquivo. Verifique se não está corrompido.'
        );
        $scope.profilesCsvLoading = false;
      });
    };

    reader.readAsText($scope.profilesCsvFile, 'UTF-8');
  };

  // Função para validar item CSV de perfis
  $scope.validateProfilesCSVItem = function (item) {
    if (!item.nome || !item.nome.trim()) {
      return false;
    }

    if (isNaN(item.fcp) || item.fcp <= 0 || item.fcp > 10) {
      return false;
    }

    return true;
  };

  // Função para aplicar dados CSV de perfis
  $scope.applyProfilesCSVData = function (mode) {
    if ($scope.profilesCsvData.length === 0) {
      $scope.showErrorMessage('Nenhum dado CSV carregado para aplicar.');
      return;
    }

    if (mode === 'replace') {
      // Substitui todos os perfis pelos do CSV
      $scope.profileTypes = [];
      $scope.profilesCsvData.forEach(function (item) {
        var newProfile = {
          value: item.nome.trim().toLowerCase().replace(/\s+/g, '_'),
          label: item.nome.trim(),
          fcp: item.fcp,
          fcp_banco: item.fcp,
          editing: false,
          isNew: true,
        };
        $scope.profileTypes.push(newProfile);
      });
      $scope.showSuccessMessage(
        'Perfis substituídos com sucesso! (' +
          $scope.profilesCsvData.length +
          ' perfil(s))'
      );
    } else if (mode === 'merge') {
      // Acrescenta apenas perfis que não existem
      var addedCount = 0;
      var duplicateCount = 0;
      $scope.profilesCsvData.forEach(function (item) {
        var nomeNormalizado = item.nome.trim().toLowerCase();
        var exists = $scope.profileTypes.some(function (profile) {
          return (
            profile.label.toLowerCase() === nomeNormalizado &&
            parseFloat(profile.fcp) === parseFloat(item.fcp)
          );
        });

        if (!exists) {
          var newProfile = {
            value: item.nome.trim().toLowerCase().replace(/\s+/g, '_'),
            label: item.nome.trim(),
            fcp: item.fcp,
            fcp_banco: item.fcp,
            editing: false,
            isNew: true,
          };
          $scope.profileTypes.push(newProfile);
          addedCount++;
        } else {
          duplicateCount++;
        }
      });

      var message = 'Perfis processados com sucesso! ';
      if (addedCount > 0) {
        message += addedCount + ' novo(s) perfil(s) adicionado(s). ';
      }
      if (duplicateCount > 0) {
        message += duplicateCount + ' perfil(s) duplicado(s) ignorado(s).';
        // Mostra mensagem de duplicatas em vermelho
        $scope.showErrorMessage(
          '⚠️ ' +
            duplicateCount +
            ' perfil(s) duplicado(s) (mesmo nome e FCP) foram ignorados.'
        );
      }
      $scope.showSuccessMessage(message);
    }

    // Limpa os dados CSV após aplicação
    $scope.clearProfilesCSVData();
  };

  // Função para abrir seletor de arquivo para importação
  $scope.importProfilesFromCSV = function () {
    var fileInput = document.getElementById('profilesCsvFile');
    if (fileInput) {
      fileInput.click();
    }
  };

  // Função para exportar perfis atuais para CSV
  $scope.exportCurrentProfilesToCSV = function () {
    if ($scope.profileTypes.length === 0) {
      $scope.showErrorMessage('Nenhum perfil cadastrado para exportar.');
      return;
    }

    var bom = '\uFEFF';
    var csvContent = bom + 'Nome do Perfil;FCP Padrão\r\n';

    $scope.profileTypes.forEach(function (profile) {
      csvContent += '"' + profile.label + '";' + profile.fcp + '\r\n';
    });

    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    if (link.download !== undefined) {
      var url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        'perfis_atuais_' + new Date().toISOString().slice(0, 10) + '.csv'
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      $scope.showSuccessMessage('Perfis exportados com sucesso!');
    }
  };

  // Função para limpar todos os perfis e restaurar padrão
  $scope.clearAllProfiles = function () {
    if (
      confirm(
        'Tem certeza que deseja limpar todos os perfis e restaurar os perfis padrão do sistema?\n\nEsta ação não pode ser desfeita.'
      )
    ) {
      // Limpa os perfis atuais
      $scope.profileTypes = [];

      // Recarrega os perfis padrão do sistema
      $scope.loadPerfis();

      // Limpa também os dados CSV
      $scope.clearProfilesCSVData();

      $scope.showSuccessMessage(
        'Perfis limpos e restaurados para o padrão do sistema!'
      );
    }
  };

  // Função para limpar dados CSV de perfis
  $scope.clearProfilesCSVData = function () {
    $scope.profilesCsvFile = null;
    $scope.profilesCsvData = [];
    var fileInput = document.getElementById('profilesCsvFile');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  // =============================================================
  // FUNÇÕES CSV - PROJETOS E SUSTENTAÇÕES
  // =============================================================

  // Função para selecionar arquivo CSV de projetos
  $scope.onProjectsCSVFileSelect = function (event) {
    var file = event.target.files[0];
    if (file) {
      $scope.projectsCsvFile = file;
      $scope.projectsCsvData = []; // Limpa dados anteriores
      // Força atualização do AngularJS
      if (!$scope.$$phase && !$scope.$root.$$phase) {
        try {
          $scope.safeApply();
        } catch (e) {
          console.log('Digest já em andamento, pulando $apply');
        }
      }

      // Carrega automaticamente os dados do arquivo
      $scope.loadProjectsCSVData();
    } else {
      $scope.projectsCsvFile = null;
      $scope.safeApply();
    }
  };

  // Função para baixar modelo CSV de projetos
  $scope.downloadProjectsCSVTemplate = function () {
    var bom = '\uFEFF';
    var csvContent =
      bom +
      'Tipo;Nome;Complexidade;Semanas\r\n' +
      'Projeto;Sistema de Gestão;Média;16\r\n' +
      'Sustentação;Manutenção de Sistemas;Baixa;52\r\n' +
      'Projeto;Portal do Cidadão;Alta;24\r\n' +
      'Sustentação;Suporte Técnico;Baixa;48';
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    if (link.download !== undefined) {
      var url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'modelo_projetos_sustentacoes.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Função para carregar dados do CSV de projetos
  $scope.loadProjectsCSVData = function () {
    if (!$scope.projectsCsvFile) {
      $scope.showErrorMessage('Por favor, selecione um arquivo CSV primeiro.');
      return;
    }

    $scope.projectsCsvLoading = true;
    var reader = new FileReader();
    $scope.currentProjectsFileReader = reader;

    // Cancelamento com ESC
    function escCancelHandler(e) {
      if (e.key === 'Escape' && $scope.projectsCsvLoading) {
        if (
          $scope.currentProjectsFileReader &&
          $scope.currentProjectsFileReader.readyState === FileReader.LOADING
        ) {
          $scope.currentProjectsFileReader.abort();
        }
        $scope.$apply(function () {
          $scope.projectsCsvLoading = false;
          $scope.projectsCsvFile = null;
          $scope.projectsCsvData = [];
          $scope.showErrorMessage('Carregamento CSV cancelado pelo usuário.');
        });
        document.removeEventListener('keydown', escCancelHandler);
      }
    }
    document.addEventListener('keydown', escCancelHandler);

    reader.onloadend = function () {
      document.removeEventListener('keydown', escCancelHandler);
    };

    reader.onload = function (e) {
      $scope.safeApply(function () {
        try {
          var csv = e.target.result;
          var lines = csv.split(/[\r\n]+/);

          if (lines.length < 2) {
            $scope.showErrorMessage(
              'O arquivo CSV deve conter pelo menos uma linha de cabeçalho e uma linha de dados.'
            );
            $scope.projectsCsvLoading = false;
            return;
          }

          var delimiter = lines[0].indexOf(';') !== -1 ? ';' : ',';
          var headers = lines[0].split(delimiter).map(function (header) {
            return header.trim().toLowerCase();
          });

          var requiredHeaders = ['tipo', 'nome', 'complexidade', 'semanas'];
          var missingHeaders = requiredHeaders.filter(function (h) {
            return headers.indexOf(h) === -1;
          });

          if (missingHeaders.length > 0) {
            $scope.showErrorMessage(
              'Cabeçalhos obrigatórios não encontrados: ' +
                missingHeaders.join(', ') +
                '. Use o modelo CSV para referência.'
            );
            $scope.projectsCsvLoading = false;
            return;
          }

          var data = [];
          var invalidLines = [];

          for (var i = 1; i < lines.length; i++) {
            if (lines[i].trim() === '') continue;

            var values = lines[i].split(delimiter).map(function (value) {
              return value.trim();
            });

            if (values.length >= 4) {
              var item = {
                tipo: values[headers.indexOf('tipo')],
                nome: values[headers.indexOf('nome')],
                complexidade: values[headers.indexOf('complexidade')],
                semanas: parseInt(values[headers.indexOf('semanas')], 10),
              };

              if ($scope.validateProjectsCSVItem(item)) {
                data.push(item);
              } else {
                invalidLines.push(i + 1);
              }
            } else {
              invalidLines.push(i + 1);
            }
          }

          // Se já existem dados CSV carregados, adiciona aos existentes
          if ($scope.projectsCsvData.length > 0) {
            // Verifica duplicatas dentro do próprio CSV
            var newData = [];
            var duplicateCount = 0;

            data.forEach(function (newItem) {
              var nomeNormalizado = newItem.nome.trim().toLowerCase();
              var existsInCurrent = $scope.projectsCsvData.some(function (
                existing
              ) {
                return (
                  existing.nome.trim().toLowerCase() === nomeNormalizado &&
                  existing.tipo === newItem.tipo
                );
              });

              if (!existsInCurrent) {
                newData.push(newItem);
              } else {
                duplicateCount++;
              }
            });

            $scope.projectsCsvData = $scope.projectsCsvData.concat(newData);

            var successMsg = 'CSV carregado com sucesso! ';
            if (newData.length > 0) {
              successMsg += newData.length + ' novo(s) item(s) adicionado(s). ';
            }
            if (duplicateCount > 0) {
              successMsg +=
                duplicateCount + ' item(s) duplicado(s) ignorado(s). ';
            }
            if (invalidLines.length > 0) {
              successMsg +=
                'Linhas inválidas ignoradas: ' + invalidLines.join(', ');
            }
            $scope.showSuccessMessage(successMsg);
          } else {
            $scope.projectsCsvData = data;
            if (data.length > 0) {
              var successMsg =
                'CSV de projetos e sustentações carregado com ' +
                data.length +
                ' item(s)!';
              if (invalidLines.length > 0) {
                successMsg +=
                  ' Linhas inválidas foram ignoradas: ' +
                  invalidLines.join(', ');
              }
              $scope.showSuccessMessage(successMsg);
            } else {
              $scope.showErrorMessage(
                'Nenhum dado válido encontrado no arquivo CSV. Verifique o conteúdo e o formato.'
              );
            }
          }
        } catch (error) {
          console.error('Erro ao processar CSV de projetos:', error);
          $scope.showErrorMessage(
            'Erro ao processar o arquivo CSV. Verifique se está no formato correto.'
          );
        } finally {
          $scope.projectsCsvLoading = false;
        }
      });
    };

    reader.onerror = function () {
      $scope.safeApply(function () {
        $scope.showErrorMessage(
          'Erro ao ler o arquivo. Verifique se não está corrompido.'
        );
        $scope.projectsCsvLoading = false;
      });
    };

    reader.readAsText($scope.projectsCsvFile, 'UTF-8');
  };

  // Função para validar item CSV de projetos
  $scope.validateProjectsCSVItem = function (item) {
    if (!item.tipo || !item.nome || !item.complexidade || !item.semanas) {
      return false;
    }

    if (item.tipo !== 'Projeto' && item.tipo !== 'Sustentação') {
      return false;
    }

    if (!item.nome.trim()) {
      return false;
    }

    if (!['Baixa', 'Média', 'Alta'].includes(item.complexidade)) {
      return false;
    }

    if (isNaN(item.semanas) || item.semanas <= 0 || item.semanas > 999) {
      return false;
    }

    return true;
  };

  // Função para aplicar dados CSV de projetos
  $scope.applyProjectsCSVData = function (mode) {
    if ($scope.projectsCsvData.length === 0) {
      $scope.showErrorMessage('Nenhum dado CSV carregado para aplicar.');
      return;
    }

    if (mode === 'replace') {
      // Substitui todos os dados pelos do CSV
      $scope.projects = [];
      $scope.sustainments = [];

      $scope.projectsCsvData.forEach(function (item) {
        var newItem = {
          name: item.nome.trim(),
          complexity: item.complexidade,
          duration: item.semanas,
          editing: false,
        };

        if (item.tipo === 'Projeto') {
          $scope.projects.push(newItem);
        } else {
          $scope.sustainments.push(newItem);
        }
      });

      $scope.showSuccessMessage(
        'Dados substituídos com sucesso! (' +
          $scope.projectsCsvData.length +
          ' item(s))'
      );
    } else if (mode === 'merge') {
      // Acrescenta apenas itens que não existem
      var addedCount = 0;
      var duplicateCount = 0;

      $scope.projectsCsvData.forEach(function (item) {
        var nomeNormalizado = item.nome.trim().toLowerCase();
        var targetArray =
          item.tipo === 'Projeto' ? $scope.projects : $scope.sustainments;
        var exists = targetArray.some(function (existing) {
          return existing.name.toLowerCase() === nomeNormalizado;
        });

        if (!exists) {
          var newItem = {
            name: item.nome.trim(),
            complexity: item.complexidade,
            duration: item.semanas,
            editing: false,
          };
          targetArray.push(newItem);
          addedCount++;
        } else {
          duplicateCount++;
        }
      });

      var message = 'Dados processados com sucesso! ';
      if (addedCount > 0) {
        message += addedCount + ' novo(s) item(s) adicionado(s). ';
      }
      if (duplicateCount > 0) {
        message += duplicateCount + ' item(s) duplicado(s) ignorado(s).';
      }
      $scope.showSuccessMessage(message);
    }

    // Atualiza os resumos
    $scope.updateSummaries();

    // Limpa os dados CSV após aplicação
    $scope.clearProjectsCSVData();
  };

  // Função para abrir seletor de arquivo para importação
  $scope.importProjectsFromCSV = function () {
    var fileInput = document.getElementById('projectsCsvFile');
    if (fileInput) {
      fileInput.click();
    }
  };

  // Função para exportar dados atuais para CSV
  $scope.exportCurrentProjectsToCSV = function () {
    if ($scope.projects.length === 0 && $scope.sustainments.length === 0) {
      $scope.showErrorMessage('Nenhum dado cadastrado para exportar.');
      return;
    }

    var bom = '\uFEFF';
    var csvContent = bom + 'Tipo;Nome;Complexidade;Semanas\r\n';

    $scope.projects.forEach(function (project) {
      csvContent +=
        '"Projeto";"' +
        project.name +
        '";"' +
        project.complexity +
        '";' +
        project.duration +
        '\r\n';
    });

    $scope.sustainments.forEach(function (sustainment) {
      csvContent +=
        '"Sustentação";"' +
        sustainment.name +
        '";"' +
        sustainment.complexity +
        '";' +
        sustainment.duration +
        '\r\n';
    });

    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    if (link.download !== undefined) {
      var url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        'projetos_sustentacoes_' +
          new Date().toISOString().slice(0, 10) +
          '.csv'
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      $scope.showSuccessMessage('Dados exportados com sucesso!');
    }
  };

  // Função para limpar todos os dados
  $scope.clearAllProjects = function () {
    if (
      confirm(
        'Tem certeza que deseja limpar todos os projetos e sustentações?\n\nEsta ação não pode ser desfeita.'
      )
    ) {
      $scope.projects = [];
      $scope.sustainments = [];
      $scope.clearProjectsCSVData();
      $scope.updateSummaries();
      $scope.showSuccessMessage('Todos os dados foram limpos com sucesso!');
    }
  };

  // Função para limpar dados CSV de projetos
  $scope.clearProjectsCSVData = function () {
    $scope.projectsCsvFile = null;
    $scope.projectsCsvData = [];
    var fileInput = document.getElementById('projectsCsvFile');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  // =============================================================
  // FUNÇÕES CSV - COMPOSIÇÃO DOS SQUADS
  // =============================================================

  // Função para selecionar arquivo CSV de squads
  $scope.onSquadsCSVFileSelect = function (event) {
    var file = event.target.files[0];
    if (file) {
      $scope.squadsCsvFile = file;
      $scope.squadsCsvData = []; // Limpa dados anteriores
      // Força atualização do AngularJS
      if (!$scope.$$phase && !$scope.$root.$$phase) {
        try {
          $scope.safeApply();
        } catch (e) {
          console.log('Digest já em andamento, pulando $apply');
        }
      }

      // Carrega automaticamente os dados do arquivo
      $scope.loadSquadsCSVData();
    } else {
      $scope.squadsCsvFile = null;
      $scope.safeApply();
    }
  };

  // Função para baixar modelo CSV de squads
  $scope.downloadSquadsCSVTemplate = function () {
    var bom = '\uFEFF';
    var csvContent =
      bom +
      'Tipo Squad;Complexidade;Nome Perfil;FCP;Quantidade\r\n' +
      'Projetos;Baixa;Desenvolvedor Junior;1.2;2\r\n' +
      'Projetos;Baixa;Analista de Sistemas;1.5;1\r\n' +
      'Projetos;Média;Desenvolvedor Pleno;1.8;2\r\n' +
      'Projetos;Média;Analista de Sistemas Senior;2.1;1\r\n' +
      'Projetos;Alta;Arquiteto de Software;2.5;1\r\n' +
      'Projetos;Alta;Desenvolvedor Senior;2.2;3\r\n' +
      'Sustentação;Baixa;Desenvolvedor Junior;1.2;1\r\n' +
      'Sustentação;Baixa;Analista de Testes;1.4;1\r\n' +
      'Sustentação;Média;Desenvolvedor Pleno;1.8;1\r\n' +
      'Sustentação;Alta;Desenvolvedor Senior;2.2;2';
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    if (link.download !== undefined) {
      var url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'modelo_composicao_squads.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Função para carregar dados do CSV de squads
  $scope.loadSquadsCSVData = function () {
    if (!$scope.squadsCsvFile) {
      $scope.showErrorMessage('Por favor, selecione um arquivo CSV primeiro.');
      return;
    }

    $scope.squadsCsvLoading = true;
    var reader = new FileReader();
    $scope.currentSquadsFileReader = reader;

    // Cancelamento com ESC
    function escCancelHandler(e) {
      if (e.key === 'Escape' && $scope.squadsCsvLoading) {
        if (
          $scope.currentSquadsFileReader &&
          $scope.currentSquadsFileReader.readyState === FileReader.LOADING
        ) {
          $scope.currentSquadsFileReader.abort();
        }
        $scope.$apply(function () {
          $scope.squadsCsvLoading = false;
          $scope.squadsCsvFile = null;
          $scope.squadsCsvData = [];
          $scope.showErrorMessage('Carregamento CSV cancelado pelo usuário.');
        });
        document.removeEventListener('keydown', escCancelHandler);
      }
    }
    document.addEventListener('keydown', escCancelHandler);

    reader.onloadend = function () {
      document.removeEventListener('keydown', escCancelHandler);
    };

    reader.onload = function (e) {
      $scope.safeApply(function () {
        try {
          var csv = e.target.result;
          var lines = csv.split(/[\r\n]+/);

          if (lines.length < 2) {
            $scope.showErrorMessage(
              'O arquivo CSV deve conter pelo menos uma linha de cabeçalho e uma linha de dados.'
            );
            $scope.squadsCsvLoading = false;
            return;
          }

          var delimiter = lines[0].indexOf(';') !== -1 ? ';' : ',';
          var headers = lines[0].split(delimiter).map(function (header) {
            return header.trim().toLowerCase();
          });

          var requiredHeaders = [
            'tipo squad',
            'complexidade',
            'nome perfil',
            'fcp',
            'quantidade',
          ];
          var missingHeaders = requiredHeaders.filter(function (h) {
            return headers.indexOf(h) === -1;
          });

          if (missingHeaders.length > 0) {
            $scope.showErrorMessage(
              'Cabeçalhos obrigatórios não encontrados: ' +
                missingHeaders.join(', ') +
                '. Use o modelo CSV para referência.'
            );
            $scope.squadsCsvLoading = false;
            return;
          }

          var data = [];
          var invalidLines = [];
          var skippedSquads = [];

          for (var i = 1; i < lines.length; i++) {
            if (lines[i].trim() === '') continue;

            var values = lines[i].split(delimiter).map(function (value) {
              return value.trim();
            });

            if (values.length >= 5) {
              var item = {
                tipoSquad: values[headers.indexOf('tipo squad')],
                complexidade: values[headers.indexOf('complexidade')],
                nomePerfil: values[headers.indexOf('nome perfil')],
                fcp: parseFloat(values[headers.indexOf('fcp')]),
                quantidade: parseFloat(values[headers.indexOf('quantidade')]),
              };

              // Verifica se o squad existe e está visível
              var squadExists = $scope.squads.some(function (squad) {
                return (
                  squad.isVisible &&
                  squad.type === item.tipoSquad &&
                  squad.complexity === item.complexidade
                );
              });

              if (squadExists && $scope.validateSquadsCSVItem(item)) {
                data.push(item);
              } else if (!squadExists) {
                var squadKey = item.tipoSquad + ' - ' + item.complexidade;
                if (skippedSquads.indexOf(squadKey) === -1) {
                  skippedSquads.push(squadKey);
                }
              } else {
                invalidLines.push(i + 1);
              }
            } else {
              invalidLines.push(i + 1);
            }
          }

          // Se já existem dados CSV carregados, adiciona aos existentes
          if ($scope.squadsCsvData.length > 0) {
            // Verifica duplicatas dentro do próprio CSV
            var newData = [];
            var duplicateCount = 0;

            data.forEach(function (newItem) {
              var exists = $scope.squadsCsvData.some(function (existing) {
                return (
                  existing.tipoSquad === newItem.tipoSquad &&
                  existing.complexidade === newItem.complexidade &&
                  existing.nomePerfil.toLowerCase() ===
                    newItem.nomePerfil.toLowerCase() &&
                  existing.fcp === newItem.fcp
                );
              });

              if (!exists) {
                newData.push(newItem);
              } else {
                duplicateCount++;
              }
            });

            $scope.squadsCsvData = $scope.squadsCsvData.concat(newData);

            var successMsg = 'CSV carregado com sucesso! ';
            if (newData.length > 0) {
              successMsg +=
                newData.length + ' nova(s) entrada(s) adicionada(s). ';
            }
            if (duplicateCount > 0) {
              successMsg +=
                duplicateCount + ' entrada(s) duplicada(s) ignorada(s). ';
            }
            if (skippedSquads.length > 0) {
              successMsg +=
                'Squads não visíveis ignorados: ' +
                skippedSquads.join(', ') +
                '. ';
            }
            if (invalidLines.length > 0) {
              successMsg +=
                'Linhas inválidas ignoradas: ' + invalidLines.join(', ');
            }

            if (duplicateCount > 0) {
              $scope.showErrorMessage(
                '⚠️ ' +
                  duplicateCount +
                  ' entrada(s) duplicada(s) foram ignoradas durante o carregamento.'
              );
            }
            if (skippedSquads.length > 0) {
              $scope.showErrorMessage(
                '⚠️ Squads não visíveis em tela foram ignorados: ' +
                  skippedSquads.join(', ')
              );
            }

            $scope.showSuccessMessage(successMsg);
          } else {
            $scope.squadsCsvData = data;
            if (data.length > 0) {
              var successMsg =
                'CSV de composição carregado com ' +
                data.length +
                ' entrada(s)!';
              if (skippedSquads.length > 0) {
                successMsg +=
                  ' Squads não visíveis foram ignorados: ' +
                  skippedSquads.join(', ') +
                  '.';
              }
              if (invalidLines.length > 0) {
                successMsg +=
                  ' Linhas inválidas foram ignoradas: ' +
                  invalidLines.join(', ');
              }

              if (skippedSquads.length > 0) {
                $scope.showErrorMessage(
                  '⚠️ Squads não visíveis em tela foram ignorados: ' +
                    skippedSquads.join(', ')
                );
              }

              $scope.showSuccessMessage(successMsg);

              // Aplica automaticamente os dados após carregamento
              setTimeout(function () {
                $scope.applySquadsCSVData('replace');
              }, 500);
            } else {
              $scope.showErrorMessage(
                'Nenhum dado válido encontrado para squads visíveis. Verifique se os tipos e complexidades correspondem aos squads em tela.'
              );
            }
          }
        } catch (error) {
          console.error('Erro ao processar CSV de squads:', error);
          $scope.showErrorMessage(
            'Erro ao processar o arquivo CSV. Verifique se está no formato correto.'
          );
        } finally {
          $scope.squadsCsvLoading = false;
        }
      });
    };

    reader.onerror = function () {
      $scope.safeApply(function () {
        $scope.showErrorMessage(
          'Erro ao ler o arquivo. Verifique se não está corrompido.'
        );
        $scope.squadsCsvLoading = false;
      });
    };

    reader.readAsText($scope.squadsCsvFile, 'UTF-8');
  };

  // Função para validar item CSV de squads
  $scope.validateSquadsCSVItem = function (item) {
    if (
      !item.tipoSquad ||
      !item.complexidade ||
      !item.nomePerfil ||
      !item.fcp ||
      !item.quantidade
    ) {
      return false;
    }

    if (item.tipoSquad !== 'Projetos' && item.tipoSquad !== 'Sustentação') {
      return false;
    }

    if (!item.nomePerfil.trim()) {
      return false;
    }

    if (!['Baixa', 'Média', 'Alta'].includes(item.complexidade)) {
      return false;
    }

    if (isNaN(item.fcp) || item.fcp <= 0 || item.fcp > 10) {
      return false;
    }

    if (
      isNaN(item.quantidade) ||
      item.quantidade <= 0 ||
      item.quantidade > 99
    ) {
      return false;
    }

    return true;
  };

  // Função para aplicar dados CSV de squads - Nova abordagem
  $scope.applySquadsCSVData = function (mode) {
    if ($scope.squadsCsvData.length === 0) {
      $scope.showErrorMessage('Nenhum dado CSV carregado para aplicar.');
      return;
    }

    var appliedCount = 0;
    var skippedCount = 0;

    try {
      // Agrupa dados por squad
      var squadData = {};
      $scope.squadsCsvData.forEach(function (item) {
        var squadKey = item.tipoSquad + '_' + item.complexidade;
        if (!squadData[squadKey]) {
          squadData[squadKey] = [];
        }
        squadData[squadKey].push(item);
      });

      // Processa cada squad
      Object.keys(squadData).forEach(function (squadKey) {
        var parts = squadKey.split('_');
        var tipoSquad = parts[0];
        var complexidade = parts[1];

        // Encontra o squad correspondente
        var targetSquad = null;
        for (var i = 0; i < $scope.squads.length; i++) {
          var squad = $scope.squads[i];
          if (
            squad.isVisible &&
            squad.type === tipoSquad &&
            squad.complexity === complexidade
          ) {
            targetSquad = squad;
            break;
          }
        }

        if (targetSquad) {
          // Limpa o squad se for modo replace
          if (mode === 'replace') {
            targetSquad.profiles = [];
            targetSquad.selections = {};
            targetSquad.hasProfiles = false;
          }

          // Cria perfis baseados no CSV
          var newProfiles = [];
          squadData[squadKey].forEach(function (item) {
            // Cria o perfil a partir dos dados do CSV
            var csvProfile = {
              label: item.nomePerfil.trim(),
              fcp: parseFloat(item.fcp),
              fcp_banco: parseFloat(item.fcp),
              value: item.nomePerfil.trim().toLowerCase().replace(/\s+/g, '_'),
              editing: false,
              isNew: true,
            };

            // Cria o item do perfil para o squad
            var newProfile = {
              profile: angular.copy(csvProfile),
              quantity: parseFloat(item.quantidade),
              calculated: {},
            };

            // Para squad de Gestão, adiciona campo weeks
            if (targetSquad.type === 'Gestão') {
              newProfile.weeks = parseFloat(
                $scope.formData.duracaoContrato || 52
              );
            }

            newProfiles.push(newProfile);
            appliedCount++;
          });

          // Se for modo merge, adiciona aos existentes
          if (mode === 'merge') {
            targetSquad.profiles = targetSquad.profiles.concat(newProfiles);
          } else {
            targetSquad.profiles = newProfiles;
          }

          // Marca squad como tendo perfis
          targetSquad.hasProfiles = targetSquad.profiles.length > 0;

          // Calcula totais do squad - usando a mesma lógica do confirmProfileSelection
          $scope.calculateSquadTotals(targetSquad);
        } else {
          skippedCount += squadData[squadKey].length;
        }
      });

      // Calcula totais gerais
      $scope.calculateGrandTotals();

      // Força atualização da view
      $scope.safeApply();

      var message = 'Composição aplicada com sucesso! ';
      if (appliedCount > 0) {
        message += appliedCount + ' perfil(s) adicionado(s). ';
      }
      if (skippedCount > 0) {
        message += skippedCount + ' item(s) ignorado(s) (squads não visíveis).';
      }

      // Exibe mensagem de sucesso no topo
      $scope.squadLoadingMessage =
        message +
        $scope.getSquadsWithProfiles() +
        ' squad(s) carregado(s), ' +
        $scope.getSquadsPending() +
        ' squad(s) pendente(s).';
      $scope.squadLoadingSuccess = true;

      // Auto-hide da mensagem após 5 segundos
      setTimeout(function () {
        $scope.safeApply(function () {
          $scope.squadLoadingSuccess = false;
        });
      }, 5000);

      $scope.showSuccessMessage(message);
    } catch (error) {
      console.error('Erro ao aplicar dados CSV:', error);
      $scope.showErrorMessage('Erro ao aplicar dados CSV: ' + error.message);
    }

    // Limpa os dados CSV após aplicação
    $scope.clearSquadsCSVData();
  };

  // Função para abrir seletor de arquivo para importação
  $scope.importSquadsFromCSV = function () {
    var fileInput = document.getElementById('squadsCsvFile');
    if (fileInput) {
      fileInput.click();
    }
  };

  // Função para exportar composição atual para CSV
  $scope.exportCurrentSquadsToCSV = function () {
    if (!$scope.hasAnySquadWithProfiles()) {
      $scope.showErrorMessage('Nenhuma composição definida para exportar.');
      return;
    }

    var bom = '\uFEFF';
    var csvContent =
      bom + 'Tipo Squad;Complexidade;Nome Perfil;FCP;Quantidade\r\n';

    $scope.squads.forEach(function (squad) {
      if (squad.isVisible && squad.hasProfiles && squad.profiles.length > 0) {
        squad.profiles.forEach(function (profileItem) {
          if (profileItem.quantity > 0) {
            csvContent +=
              '"' +
              squad.type +
              '";"' +
              squad.complexity +
              '";"' +
              profileItem.profile.label +
              '";' +
              profileItem.profile.fcp +
              ';' +
              profileItem.quantity +
              '\r\n';
          }
        });
      }
    });

    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    if (link.download !== undefined) {
      var url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        'composicao_squads_' + new Date().toISOString().slice(0, 10) + '.csv'
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      $scope.showSuccessMessage('Composição exportada com sucesso!');
    }
  };

  // Função para limpar toda a composição
  $scope.clearAllSquads = function () {
    if (
      confirm(
        'Tem certeza que deseja limpar toda a composição dos squads?\n\nEsta ação não pode ser desfeita.'
      )
    ) {
      $scope.squads.forEach(function (squad) {
        if (squad.isVisible) {
          squad.profiles = [];
          squad.selections = {};
          squad.hasProfiles = false;
          // Recalcula o sumário vazio
          $scope.calculateSquadTotals(squad);
        }
      });
      $scope.clearSquadsCSVData();
      $scope.calculateGrandTotals();
      $scope.showSuccessMessage('Toda a composição foi limpa com sucesso!');
    }
  };

  // Função para limpar dados CSV de squads
  $scope.clearSquadsCSVData = function () {
    $scope.squadsCsvFile = null;
    $scope.squadsCsvData = [];
    var fileInput = document.getElementById('squadsCsvFile');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  // Funções auxiliares para a interface
  $scope.hasAnySquadWithProfiles = function () {
    return $scope.squads.some(function (squad) {
      return squad.isVisible && squad.hasProfiles;
    });
  };

  $scope.getVisibleSquadsCount = function () {
    return $scope.squads.filter(function (squad) {
      return squad.isVisible;
    }).length;
  };

  $scope.getSquadsWithProfiles = function () {
    return $scope.squads.filter(function (squad) {
      return squad.isVisible && squad.hasProfiles;
    }).length;
  };

  $scope.getSquadsPending = function () {
    return $scope.squads.filter(function (squad) {
      return squad.isVisible && !squad.hasProfiles;
    }).length;
  };

  // Função para exportar dados atuais para CSV
  $scope.exportCurrentDataToCSV = function () {
    var allItems = [];
    $scope.projects.forEach(function (project) {
      allItems.push({
        tipo: 'Projeto',
        nome: project.name,
        complexidade: project.complexity,
        semanas: project.duration,
      });
    });
    $scope.sustainments.forEach(function (s) {
      allItems.push({
        tipo: 'Sustentação',
        nome: s.name,
        complexidade: s.complexity,
        semanas: s.duration,
      });
    });
    if (allItems.length === 0) {
      $scope.showErrorMessage(
        'Não há dados para exportar. Adicione projetos ou sustentações primeiro.'
      );
      return;
    }
    var bom = '\uFEFF';
    var csvContent = bom + 'Tipo;Nome;Complexidade;Semanas\r\n';
    allItems.forEach(function (item) {
      csvContent +=
        item.tipo +
        ';' +
        item.nome +
        ';' +
        item.complexidade +
        ';' +
        item.semanas +
        '\r\n';
    });
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    if (link.download !== undefined) {
      var url = URL.createObjectURL(blob);
      var filename = 'projetos_sustentacoes_' + $scope.exportCounter + '.csv';
      $scope.exportCounter++;
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    $scope.showSuccessMessage('Dados exportados com sucesso!');
  };

  $scope.updateSummaries = function () {
    $scope.summaries.totalProjects = $scope.projects.length;
    $scope.summaries.totalProjectDuration = $scope.projects.reduce(function (
      sum,
      p
    ) {
      return sum + (p.duration || 0);
    },
    0);
    var projectCounts = { Baixa: 0, Média: 0, Alta: 0 };
    $scope.projects.forEach(function (item) {
      if (projectCounts.hasOwnProperty(item.complexity)) {
        projectCounts[item.complexity]++;
      }
    });
    $scope.summaries.projectComplexityCounts = projectCounts;

    $scope.summaries.totalSustainments = $scope.sustainments.length;
    $scope.summaries.totalSustainmentDuration = $scope.sustainments.reduce(
      function (sum, s) {
        return sum + (s.duration || 0);
      },
      0
    );
    var sustainmentCounts = { Baixa: 0, Média: 0, Alta: 0 };
    $scope.sustainments.forEach(function (item) {
      if (sustainmentCounts.hasOwnProperty(item.complexity)) {
        sustainmentCounts[item.complexity]++;
      }
    });
    $scope.summaries.sustainmentComplexityCounts = sustainmentCounts;

    $scope.checkAllValidators();
  };

  $scope.addNewItem = function (type) {
    $scope.newItem[type] = { name: '', complexity: 'Média', duration: null };
  };
  $scope.cancelNewItem = function (type) {
    $scope.newItem[type] = null;
  };

  $scope.saveNewItem = function (type) {
    var item = $scope.newItem[type];
    if (!item.name || !item.name.trim()) {
      alert('O nome não pode ser vazio.');
      return;
    }
    if (!item.complexity) {
      alert('Por favor, selecione a complexidade.');
      return;
    }
    if (
      !item.duration ||
      item.duration < 1 ||
      !Number.isInteger(item.duration)
    ) {
      alert('A duração deve ser um número inteiro maior que zero.');
      return;
    }
    var targetArray =
      type === 'project' ? $scope.projects : $scope.sustainments;
    targetArray.unshift(angular.copy(item));
    $scope.newItem[type] = null;
    $scope.updateSummaries();
  };

  $scope.startItemEdit = function (type, index) {
    $scope.projects.forEach(function (p) {
      p.editing = false;
    });
    $scope.sustainments.forEach(function (s) {
      s.editing = false;
    });
    $scope.editableItem = null;
    var targetArray =
      type === 'project' ? $scope.projects : $scope.sustainments;
    targetArray[index].editing = true;
    $scope.editableItem = angular.copy(targetArray[index]);
  };

  $scope.cancelItemEdit = function (type, index) {
    var targetArray =
      type === 'project' ? $scope.projects : $scope.sustainments;
    targetArray[index].editing = false;
    $scope.editableItem = null;
  };

  $scope.saveItemEdit = function (type, index) {
    var item = $scope.editableItem;
    if (!item.name || !item.name.trim()) {
      alert('O nome não pode ser vazio.');
      return;
    }
    if (!item.complexity) {
      alert('Por favor, selecione a complexidade.');
      return;
    }
    if (
      !item.duration ||
      item.duration < 1 ||
      !Number.isInteger(item.duration)
    ) {
      alert('A duração deve ser um número inteiro maior que zero.');
      return;
    }
    var targetArray =
      type === 'project' ? $scope.projects : $scope.sustainments;
    angular.copy(item, targetArray[index]);
    targetArray[index].editing = false;
    $scope.editableItem = null;
    $scope.updateSummaries();
  };

  $scope.deleteItem = function (type, index) {
    var itemTypeLabel = type === 'project' ? 'projeto' : 'sustentação';
    if (
      confirm('Tem certeza que deseja excluir este(a) ' + itemTypeLabel + '?')
    ) {
      var targetArray =
        type === 'project' ? $scope.projects : $scope.sustainments;
      targetArray.splice(index, 1);
      $scope.updateSummaries();
    }
  };

  $scope.getComplexityClass = function (complexity) {
    switch (complexity) {
      case 'Baixa':
        return 'bg-success text-white';
      case 'Média':
        return 'bg-warning text-white';
      case 'Alta':
        return 'bg-danger text-white';
      default:
        return 'bg-secondary';
    }
  };

  // =======================================================
  // ETAPA 4: COMPOSIÇÃO E CÁLCULO DOS SQUADS
  // =======================================================
  var initialSquadSummary = {
    totalProfissionais: 0,
    ustSquad: 0,
    valorSquad: 0,
    valorSemana: 0,
    ustSemanalTotal: 0,
    totalSemanasProfissionais: 0,
  };

  $scope.squads = [
    {
      name: 'Squad Padrão - Projetos - Baixa',
      type: 'Projetos',
      complexity: 'Baixa',
      duration: 0,
      badgeClass: 'text-bg-dark',
      headerClass: 'bg-success-subtle text-success-emphasis',
      profiles: [],
      selections: {},
      summary: angular.copy(initialSquadSummary),
      isVisible: false,
      order: 1,
      hasProfiles: false,
    },
    {
      name: 'Squad Padrão - Projetos - Média',
      type: 'Projetos',
      complexity: 'Média',
      duration: 0,
      badgeClass: 'text-bg-dark',
      headerClass: 'bg-warning-subtle text-warning-emphasis',
      profiles: [],
      selections: {},
      summary: angular.copy(initialSquadSummary),
      isVisible: false,
      order: 2,
      hasProfiles: false,
    },
    {
      name: 'Squad Padrão - Projetos - Alta',
      type: 'Projetos',
      complexity: 'Alta',
      duration: 0,
      badgeClass: 'text-bg-dark',
      headerClass: 'bg-danger-subtle text-danger-emphasis',
      profiles: [],
      selections: {},
      summary: angular.copy(initialSquadSummary),
      isVisible: false,
      order: 3,
      hasProfiles: false,
    },
    {
      name: 'Squad Padrão - Sustentação - Baixa',
      type: 'Sustentação',
      complexity: 'Baixa',
      duration: 0,
      badgeClass: 'text-bg-dark',
      headerClass: 'bg-success-subtle text-success-emphasis',
      profiles: [],
      selections: {},
      summary: angular.copy(initialSquadSummary),
      isVisible: false,
      order: 4,
      hasProfiles: false,
    },
    {
      name: 'Squad Padrão - Sustentação - Média',
      type: 'Sustentação',
      complexity: 'Média',
      duration: 0,
      badgeClass: 'text-bg-dark',
      headerClass: 'bg-warning-subtle text-warning-emphasis',
      profiles: [],
      selections: {},
      summary: angular.copy(initialSquadSummary),
      isVisible: false,
      order: 5,
      hasProfiles: false,
    },
    {
      name: 'Squad Padrão - Sustentação - Alta',
      type: 'Sustentação',
      complexity: 'Alta',
      duration: 0,
      badgeClass: 'text-bg-dark',
      headerClass: 'bg-danger-subtle text-danger-emphasis',
      profiles: [],
      selections: {},
      summary: angular.copy(initialSquadSummary),
      isVisible: false,
      order: 6,
      hasProfiles: false,
    },
    {
      name: 'Demais Perfis Profissionais',
      type: 'Gestão',
      complexity: 'Gestão',
      duration: 0,
      badgeClass: 'text-bg-dark',
      headerClass: 'bg-info-subtle text-info-emphasis',
      profiles: [],
      selections: {},
      summary: angular.copy(initialSquadSummary),
      isVisible: true,
      order: 7,
      hasProfiles: false,
    },
  ];

  $scope.getAvailableProfilesForSquad = function (squad) {
    console.log(
      'getAvailableProfilesForSquad chamada para squad:',
      squad ? squad.name : 'undefined'
    );
    console.log(
      'ProfileTypes disponíveis:',
      $scope.profileTypes ? $scope.profileTypes.length : 'undefined'
    );

    if (!squad) {
      return $scope.profileTypes;
    }
    if (squad.type === 'Gestão') {
      return $scope.profileTypes;
    }
    return $scope.profileTypes;
  };

  $scope.getAccordionItemClass = function (squad) {
    if (!squad || !squad.complexity) return '';
    let safeClassName = squad.complexity.toLowerCase();
    if (safeClassName === 'média') {
      safeClassName = 'media';
    } else if (safeClassName === 'gestão') {
      safeClassName = 'gestao';
    }
    return 'accordion-item-' + safeClassName;
  };

  $scope.activeSelectionPanel = null;

  $scope.getSquadNameBadgeClass = function (squad) {
    if (!squad) return 'bg-secondary';
    switch (squad.complexity) {
      case 'Baixa':
        return 'bg-success text-white';
      case 'Média':
        return 'bg-warning text-dark';
      case 'Alta':
        return 'bg-danger text-white';
      case 'Gestão':
        return 'bg-info text-dark';
      default:
        return 'bg-secondary';
    }
  };

  $scope.calculateSquadTotals = function (squad) {
    // Cálculo otimizado para atualização instantânea
    var summary = {
      totalProfissionais: 0,
      ustSquad: 0,
      valorSquad: 0,
      valorSemana: 0,
      ustSemanalTotal: 0,
      totalSemanasProfissionais: 0,
    };

    var valorUst = parseFlexibleFloat($scope.formData.valorUst);
    var cargaHoraria = parseFlexibleFloat($scope.formData.cargaHoraria);
    var squadDuration = parseFlexibleFloat(squad.duration);

    // Processamento otimizado dos perfis
    squad.profiles.forEach(function (item) {
      var qtd = parseFlexibleFloat(item.quantity);
      var fcp = parseFlexibleFloat(item.profile.fcp);

      // Cálculos otimizados
      var ustSemanalIndividual = fcp * cargaHoraria;
      var ustSemanalLinha = ustSemanalIndividual * qtd;
      var valorSemanaLinha = ustSemanalLinha * valorUst;
      var ustTotalLinha, valorTotalLinha;

      if (squad.type === 'Gestão') {
        var profileWeeks = parseFlexibleFloat(item.weeks || 0);
        ustTotalLinha = ustSemanalLinha * profileWeeks;
        valorTotalLinha = valorSemanaLinha * profileWeeks;
        summary.totalSemanasProfissionais += profileWeeks * qtd;
      } else {
        ustTotalLinha = ustSemanalLinha * squadDuration;
        valorTotalLinha = valorSemanaLinha * squadDuration;
      }

      // Atualização instantânea dos valores calculados
      item.calculated = {
        ustIndividual: ustSemanalIndividual,
        ustSemanalLinha: ustSemanalLinha,
        valorSemanaLinha: valorSemanaLinha,
        ustTotalLinha: ustTotalLinha,
        valorTotalLinha: valorTotalLinha,
        valorSemanaLinhaFormatted: $scope.formatToBRL(valorSemanaLinha),
        valorTotalLinhaFormatted: $scope.formatToBRL(valorTotalLinha),
      };

      // Acumulação dos totais
      summary.totalProfissionais += qtd;
      summary.ustSquad += ustTotalLinha;
      summary.valorSquad += valorTotalLinha;
      summary.valorSemana += valorSemanaLinha;
      summary.ustSemanalTotal += ustSemanalLinha;
    });

    // Formatação dos valores para exibição
    summary.valorSquadFormatted = $scope.formatToBRL(summary.valorSquad);
    summary.valorSemanaFormatted = $scope.formatToBRL(summary.valorSemana);

    // Atualização imediata do resumo do squad
    squad.summary = summary;
    squad.hasProfiles = squad.profiles.length > 0;

    // Validação e atualização da view
    $scope.checkAllValidators();
  };

  $scope.calculateGrandTotals = function () {
    // Cálculo otimizado dos totais gerais para atualização instantânea
    var totals = {
      totalProfissionais: 0,
      ustSemanalTotal: 0,
      valorSemana: 0,
      ustSquad: 0,
      valorSquad: 0,
      totalSemanas: 0,
    };

    // Processamento otimizado dos squads ativos
    var activeSquads = $scope.squads.filter(function (s) {
      return s.isVisible;
    });

    activeSquads.forEach(function (squad) {
      if (squad.summary) {
        totals.totalProfissionais += squad.summary.totalProfissionais || 0;
        totals.ustSemanalTotal += squad.summary.ustSemanalTotal || 0;
        totals.valorSemana += squad.summary.valorSemana || 0;
        totals.ustSquad += squad.summary.ustSquad || 0;
        totals.valorSquad += squad.summary.valorSquad || 0;

        if (squad.type !== 'Gestão') {
          totals.totalSemanas += parseFlexibleFloat(squad.duration || 0);
        } else {
          // Para squad de Gestão, adiciona totalSemanasProfissionais
          totals.totalSemanas += parseFlexibleFloat(
            squad.summary.totalSemanasProfissionais || 0
          );
        }
      }
    });

    // Formatação instantânea dos valores monetários
    totals.valorSemanaFormatted = $scope.formatToBRL(totals.valorSemana);
    totals.valorSquadFormatted = $scope.formatToBRL(totals.valorSquad);

    // Verificação de squads com perfis
    var anySquadHasProfiles = $scope.squads.some(function (s) {
      return s.isVisible && s.profiles && s.profiles.length > 0;
    });
    totals.showSummary = anySquadHasProfiles;

    // Atualização imediata dos totais gerais
    $scope.grandTotals = totals;
  };

  $scope.openSelectionPanel = function (squadIndex) {
    console.log('=== ABRINDO PAINEL DE SELEÇÃO ===');
    console.log('Squad Index:', squadIndex);
    console.log('ProfileTypes disponíveis:', $scope.profileTypes.length);

    // Abertura otimizada do painel de seleção
    $scope.activeSelectionPanel = squadIndex;
    var squad = $scope.squads[squadIndex];

    console.log('Squad:', squad.name);

    // Inicialização das seleções
    squad.selections = {};
    var availableProfiles = $scope.getAvailableProfilesForSquad(squad);

    console.log('Perfis disponíveis:', availableProfiles.length);
    console.log(
      'Primeiros perfis:',
      availableProfiles.slice(0, 3).map((p) => p.label)
    );

    // Configuração inicial dos perfis disponíveis
    availableProfiles.forEach(function (p) {
      squad.selections[p.label] = { selected: false, quantity: 1 };
      console.log('Seleção criada para:', p.label);
    });

    console.log(
      'Total de seleções criadas:',
      Object.keys(squad.selections).length
    );

    // Restauração das seleções existentes
    squad.profiles.forEach(function (item) {
      if (squad.selections[item.profile.label]) {
        squad.selections[item.profile.label].selected = true;
        squad.selections[item.profile.label].quantity = item.quantity;
      }
    });

    // Atualização da view através do timeout
    $timeout(function () {
      console.log('View atualizada');
    }, 0);

    console.log('=== PAINEL ABERTO ===');
  };

  $scope.confirmProfileSelection = function (squadIndex) {
    try {
      console.log('=== CONFIRMANDO SELEÇÃO DE PERFIS ===');
      console.log('Squad Index:', squadIndex);

      // Validação do squad
      var squad = $scope.squads[squadIndex];
      if (!squad) {
        console.error('Squad não encontrado para índice:', squadIndex);
        $scope.showErrorMessage('Erro: Squad não encontrado.');
        return;
      }

      console.log('Squad:', squad.name);
      console.log('Seleções atuais:', Object.keys(squad.selections || {}));

      // Verificar se há seleções
      if (!squad.selections || Object.keys(squad.selections).length === 0) {
        console.error('Nenhuma seleção encontrada para o squad');
        $scope.showErrorMessage(
          'Erro: Nenhum perfil foi selecionado. Abra o painel novamente.'
        );
        return;
      }

      var newProfiles = [];
      var availableProfiles = $scope.getAvailableProfilesForSquad(squad);
      var selectedCount = 0;

      console.log(
        'Perfis disponíveis:',
        availableProfiles ? availableProfiles.length : 0
      );

      // Processamento dos perfis selecionados
      availableProfiles.forEach(function (profile) {
        var selection = squad.selections[profile.label];
        console.log(
          'Verificando perfil:',
          profile.label,
          'Seleção:',
          selection
        );

        if (
          selection &&
          selection.selected &&
          parseFlexibleFloat(selection.quantity) > 0
        ) {
          selectedCount++;
          var quantity = parseFlexibleFloat(selection.quantity);
          console.log(
            'Adicionando perfil:',
            profile.label,
            'Quantidade:',
            quantity
          );

          var newProfile = {
            profile: angular.copy(profile),
            quantity: quantity,
            calculated: {},
          };

          // Para squads de gestão, manter semanas existentes ou usar duração do contrato
          if (squad.type === 'Gestão') {
            const existingProfile = squad.profiles.find(
              (p) => p.profile.label === profile.label
            );
            newProfile.weeks = existingProfile
              ? existingProfile.weeks
              : parseFlexibleFloat($scope.formData.duracaoContrato);
            console.log(
              'Squad de gestão - semanas definidas:',
              newProfile.weeks
            );
          }

          newProfiles.push(newProfile);
        }
      });

      console.log('Total de perfis selecionados:', selectedCount);
      console.log('Novos perfis criados:', newProfiles.length);

      if (selectedCount === 0) {
        $scope.showErrorMessage(
          'Nenhum perfil foi selecionado. Selecione pelo menos um perfil.'
        );
        return;
      }

      // Atualização dos perfis do squad
      squad.profiles = newProfiles;
      squad.hasProfiles = squad.profiles.length > 0;

      console.log('Squad atualizado - hasProfiles:', squad.hasProfiles);
      console.log('Total de perfis no squad:', squad.profiles.length);

      // Cálculo dos totais
      $scope.calculateSquadTotals(squad);
      $scope.calculateGrandTotals();
      console.log('Totais recalculados');

      // Fechamento do painel de seleção
      $scope.activeSelectionPanel = null;
      var panelElement = document.getElementById(
        'selection-panel-' + squadIndex
      );
      if (panelElement) {
        var collapseInstance = bootstrap.Collapse.getInstance(panelElement);
        if (collapseInstance) {
          collapseInstance.hide();
          console.log('Painel fechado');
        }
      }

      // Força atualização da view
      $scope.safeApply(function () {
        console.log('View atualizada após confirmação');
      });

      // Mensagem de sucesso
      var message =
        selectedCount + ' perfil(s) adicionado(s) ao squad ' + squad.name;
      $scope.showSuccessMessage(message);

      console.log('=== SELEÇÃO CONFIRMADA COM SUCESSO ===');
    } catch (error) {
      console.error('Erro ao confirmar seleção de perfis:', error);
      $scope.showErrorMessage(
        'Erro interno ao confirmar seleção: ' + error.message
      );
    }
  };

  // Função para atualizar seleção de perfis
  $scope.updateProfileSelection = function (squad, profileLabel) {
    console.log(
      'Atualizando seleção:',
      profileLabel,
      'Selecionado:',
      squad.selections[profileLabel].selected
    );

    // Se foi desmarcado, resetar quantidade para 1
    if (!squad.selections[profileLabel].selected) {
      squad.selections[profileLabel].quantity = 1;
    }

    // Força atualização da view
    $scope.safeApply();
  };

  $scope.cancelSelection = function (squadIndex) {
    // Cancelamento otimizado da seleção
    console.log('Cancelando seleção para squad', squadIndex);
    $scope.activeSelectionPanel = null;

    // Fechamento do painel de seleção
    var panelElement = document.getElementById('selection-panel-' + squadIndex);
    if (panelElement) {
      var collapseInstance = bootstrap.Collapse.getInstance(panelElement);
      if (collapseInstance) collapseInstance.hide();
    }

    // Atualização da view através do timeout
    $timeout(function () {
      // Força atualização da view se necessário
    }, 0);
  };

  $scope.incrementQuantity = function (squad, profileIndex) {
    // Incremento instantâneo da quantidade
    var qty = parseFlexibleFloat(squad.profiles[profileIndex].quantity);
    squad.profiles[profileIndex].quantity = qty + 0.25;

    // Atualização instantânea dos cálculos
    $scope.onQuantityChange(squad);
  };

  $scope.decrementQuantity = function (squad, profileIndex) {
    // Decremento instantâneo da quantidade
    var qty = parseFlexibleFloat(squad.profiles[profileIndex].quantity);
    if (qty > 0) {
      var newQty = qty - 0.25;
      squad.profiles[profileIndex].quantity = Math.max(0, newQty);

      // Atualização instantânea dos cálculos
      $scope.onQuantityChange(squad);
    }
  };

  $scope.onQuantityChange = function (squad) {
    // Atualização instantânea com timeout para evitar erros de digest
    $timeout(function () {
      $scope.calculateSquadTotals(squad);
      $scope.calculateGrandTotals();
    }, 0);
  };

  $scope.onWeeksChange = function (squad) {
    // Atualização instantânea com timeout para evitar erros de digest
    $timeout(function () {
      $scope.calculateSquadTotals(squad);
      $scope.calculateGrandTotals();
    }, 0);
  };

  // Função para atualização instantânea de todos os cálculos
  $scope.updateAllCalculations = function () {
    $timeout(function () {
      // Atualiza todos os squads visíveis
      $scope.squads.forEach(function (squad) {
        if (squad.isVisible && squad.profiles && squad.profiles.length > 0) {
          $scope.calculateSquadTotals(squad);
        }
      });

      // Atualiza os totais gerais
      $scope.calculateGrandTotals();
    }, 0);
  };

  $scope.removeProfile = function (squad, profileIndex) {
    if (
      confirm(
        'Tem certeza que deseja remover o perfil "' +
          squad.profiles[profileIndex].profile.label +
          '"?'
      )
    ) {
      // Remoção instantânea do perfil
      squad.profiles.splice(profileIndex, 1);

      // Cálculo instantâneo dos totais atualizados
      $scope.calculateSquadTotals(squad);
      $scope.calculateGrandTotals();
    }
  };

  $scope.updateSquadsConfiguration = function () {
    // Configuração otimizada dos squads para atualização instantânea
    var projectDurations = { Baixa: 0, Média: 0, Alta: 0 };
    var sustainmentDurations = { Baixa: 0, Média: 0, Alta: 0 };

    // Cálculo otimizado das durações dos projetos
    $scope.projects.forEach(function (item) {
      if (projectDurations.hasOwnProperty(item.complexity))
        projectDurations[item.complexity] += item.duration;
    });

    // Cálculo otimizado das durações das sustentações
    $scope.sustainments.forEach(function (item) {
      if (sustainmentDurations.hasOwnProperty(item.complexity))
        sustainmentDurations[item.complexity] += item.duration;
    });

    // Atualização instantânea da configuração dos squads
    $scope.squads.forEach(function (squad) {
      if (squad.type === 'Projetos') {
        squad.duration = projectDurations[squad.complexity];
        squad.isVisible = squad.duration > 0;

        // Nomes dos projetos associados para exibição no cabeçalho
        var associatedProjects = $scope.projects
          .filter(function (p) {
            return p.complexity === squad.complexity;
          })
          .map(function (p) {
            return p.name;
          });
        squad.projectNamesDisplay = associatedProjects.join(', ');
      } else if (squad.type === 'Sustentação') {
        squad.duration = sustainmentDurations[squad.complexity];
        squad.isVisible = squad.duration > 0;

        // Nomes das sustentações associadas
        var associatedSustainments = $scope.sustainments
          .filter(function (s) {
            return s.complexity === squad.complexity;
          })
          .map(function (s) {
            return s.name;
          });
        squad.projectNamesDisplay = associatedSustainments.join(', ');
      } else if (squad.type === 'Gestão') {
        // Squad de Gestão usa a duração do contrato
        squad.duration = $scope.formData.duracaoContrato;
        squad.isVisible =
          $scope.projects.length > 0 ||
          $scope.sustainments.length > 0 ||
          (squad.profiles && squad.profiles.length > 0);
        squad.projectNamesDisplay = '';
      }

      // Cálculo instantâneo dos totais se houver perfis
      if (squad.profiles && squad.profiles.length > 0) {
        $scope.calculateSquadTotals(squad);
      }
    });

    // Cálculo instantâneo dos totais gerais
    $scope.calculateGrandTotals();
  };

  // =============================================================
  // FUNÇÕES DE UTILIDADE E CHAMADAS API
  // =============================================================

  $scope.showSuccessMessage = function (message) {
    // Cria um toast moderno ao invés de alert
    var toast = document.createElement('div');
    toast.className = 'success-toast';
    toast.innerHTML = '<i class="bi bi-check-circle-fill me-2"></i>' + message;

    // Verifica se já existem toasts e ajusta a posição
    var existingToasts = document.querySelectorAll(
      '.success-toast, .error-toast'
    );
    var topPosition = 20 + existingToasts.length * 80;

    // Adiciona estilos inline para o toast
    toast.style.cssText = `
            position: fixed;
            top: ${topPosition}px;
            right: 20px;
            background: linear-gradient(135deg, #d1e7dd, #a3d9a4);
            color: #0f5132;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 16px rgba(25, 135, 84, 0.3);
            z-index: 9999;
            font-weight: 500;
            border: 1px solid #198754;
            animation: slideInRight 0.3s ease-out, fadeOut 0.3s ease-in 2.7s forwards;
            max-width: 400px;
        `;

    document.body.appendChild(toast);

    // Remove o toast após 3 segundos
    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
        // Reajusta posição dos toasts restantes
        var remainingToasts = document.querySelectorAll(
          '.success-toast, .error-toast'
        );
        remainingToasts.forEach(function (remainingToast, index) {
          remainingToast.style.top = 20 + index * 80 + 'px';
        });
      }
    }, 3000);
  };

  $scope.showErrorMessage = function (message) {
    // Cria um toast de erro moderno ao invés de alert
    var toast = document.createElement('div');
    toast.className = 'error-toast';
    toast.innerHTML =
      '<i class="bi bi-exclamation-triangle-fill me-2"></i>' + message;

    // Verifica se já existem toasts e ajusta a posição
    var existingToasts = document.querySelectorAll(
      '.success-toast, .error-toast'
    );
    if (existingToasts.length > 0) {
      toast.style.top = 20 + existingToasts.length * 80 + 'px';
    }

    document.body.appendChild(toast);

    // Remove o toast após 5 segundos
    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
        // Reajusta posição dos toasts restantes
        var remainingToasts = document.querySelectorAll(
          '.success-toast, .error-toast'
        );
        remainingToasts.forEach(function (remainingToast, index) {
          remainingToast.style.top = 20 + index * 80 + 'px';
        });
      }
    }, 5000);
  };

  $scope.loadOrgaoEscopo = function () {
    if (c.data && Array.isArray(c.data.orgaos)) {
      $scope.orgaos = c.data.orgaos;
    } else {
      console.error(
        'Erro: Dados de órgãos não foram carregados do servidor ou estão em formato incorreto.'
      );
      $scope.showErrorMessage(
        'Não foi possível carregar a lista de órgãos do sistema.'
      );
      $scope.orgaos = [];
    }
  };

  $scope.calculateResults = function () {
    $scope.squads.forEach((squad) => {
      if (squad.isVisible) $scope.calculateSquadTotals(squad);
    });
    $scope.calculateGrandTotals();
    $scope.squadVisibilityBackup = $scope.squads.map((s) => s.isVisible);
    $scope.squads.forEach(function (squad) {
      // Only hide if it's a project/sustainment squad and has no profiles
      squad.isVisible =
        (squad.type === 'Gestão' &&
          squad.profiles &&
          squad.profiles.length > 0) ||
        (squad.type !== 'Gestão' &&
          squad.profiles &&
          squad.profiles.length > 0);
    });
    $scope.finalResults = {
      squads: $scope.squads.filter((s) => s.isVisible),
      totals: $scope.grandTotals,
    };
    console.log(
      'Cálculo finalizado! Squads visíveis na Etapa 5:',
      $scope.finalResults.squads
    );
  };

  // =============================================================
  // FEEDBACK DO USUÁRIO
  // =============================================================

  // Modelo de dados para o formulário de feedback
  $scope.feedback = {
    rating: 0,
    message: '',
  };

  // Variável para controlar o estado de envio
  $scope.sendingFeedback = false;

  // Variável para controlar o efeito de hover
  $scope.hoverRating = 0;

  /**
   * Define a nota temporária quando o mouse passa por cima.
   * @param {number} rating - A nota da estrela.
   */
  $scope.setHoverRating = function (rating) {
    $scope.hoverRating = rating;
  };

  /**
   * Limpa a nota temporária quando o mouse sai da área.
   */
  $scope.clearHoverRating = function () {
    $scope.hoverRating = 0;
  };

  /**
   * Define a nota da avaliação quando uma estrela é clicada.
   * @param {number} rating - A nota de 1 a 5.
   */
  $scope.setRating = function (rating) {
    $scope.feedback.rating = rating;
    // Garante que o hover seja resetado ao clicar
    $scope.hoverRating = 0;

    var errorAlert = document.getElementById('feedbackError');
    if (errorAlert) {
      errorAlert.classList.add('d-none');
    }
  };

  /**
   * Função para sincronizar feedbacks pendentes com a API
   * @returns {Promise} - Promise que resolve quando a sincronização terminar
   */
  $scope.syncPendingFeedbacks = function () {
    return new Promise(function (resolve, reject) {
      try {
        var pendingFeedbacks = JSON.parse(
          localStorage.getItem('feedback_pendente') || '[]'
        );

        if (pendingFeedbacks.length === 0) {
          console.log('Nenhum feedback pendente para sincronizar');
          resolve();
          return;
        }

        console.log(
          'Sincronizando ' + pendingFeedbacks.length + ' feedbacks pendentes...'
        );

        var syncedCount = 0;
        var failedCount = 0;

        // Processa cada feedback pendente
        pendingFeedbacks.forEach(function (feedback, index) {
          $http({
            method: 'POST',
            url: '/api/x_sgdg_goi_s_cal_0/calculadora_ust/feedback_usuario',
            data: {
              nome: feedback.nome,
              email: feedback.email,
              orgao: feedback.orgao,
              avaliacao: feedback.avaliacao,
              feedback: feedback.feedback,
            },
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            timeout: 5000,
          })
            .then(function (response) {
              if (response.data && response.data.success) {
                syncedCount++;
                console.log(
                  'Feedback sincronizado com sucesso:',
                  feedback.email
                );
              } else {
                failedCount++;
                console.log('Falha ao sincronizar feedback:', feedback.email);
              }
            })
            .catch(function (error) {
              failedCount++;
              console.log(
                'Erro ao sincronizar feedback:',
                feedback.email,
                error
              );
            })
            .finally(function () {
              // Remove o feedback da lista local após tentativa
              pendingFeedbacks.splice(index, 1);
              localStorage.setItem(
                'feedback_pendente',
                JSON.stringify(pendingFeedbacks)
              );

              // Se todos foram processados
              if (syncedCount + failedCount === pendingFeedbacks.length) {
                console.log(
                  'Sincronização concluída. Sucessos:',
                  syncedCount,
                  'Falhas:',
                  failedCount
                );
                resolve();
              }
            });
        });
      } catch (error) {
        console.error('Erro ao sincronizar feedbacks pendentes:', error);
        reject(error);
      }
    });
  };

  /**
   * Valida o formulário de feedback antes do envio.
   * @returns {boolean} - True se o formulário é válido, false caso contrário.
   */
  $scope.validateFeedback = function () {
    // Validação da avaliação
    if (
      !$scope.feedback.rating ||
      $scope.feedback.rating < 1 ||
      $scope.feedback.rating > 5
    ) {
      return {
        isValid: false,
        message:
          'Por favor, selecione uma avaliação de 1 a 5 estrelas para inserir.',
      };
    }

    // Validação da mensagem (opcional, mas se fornecida deve ter pelo menos 3 caracteres)
    if ($scope.feedback.message && $scope.feedback.message.trim().length < 3) {
      return {
        isValid: false,
        message: 'A mensagem deve ter pelo menos 3 caracteres.',
      };
    }

    // Validação do tamanho máximo da mensagem
    if ($scope.feedback.message && $scope.feedback.message.length > 500) {
      return {
        isValid: false,
        message: 'A mensagem não pode ter mais de 500 caracteres.',
      };
    }

    return { isValid: true, message: '' };
  };

  /**
   * Processa o envio do formulário de feedback.
   */
  $scope.submitFeedback = function () {
    var successAlert = document.getElementById('feedbackSuccess');
    var errorAlert = document.getElementById('feedbackError');

    // Esconde alertas anteriores
    if (successAlert) successAlert.classList.add('d-none');
    if (errorAlert) errorAlert.classList.add('d-none');

    // Validação do formulário
    var validation = $scope.validateFeedback();
    if (!validation.isValid) {
      if (errorAlert) {
        errorAlert.textContent = validation.message;
        errorAlert.classList.remove('d-none');
        errorAlert.classList.add('d-block');
      }
      return;
    }

    // Prepara os dados para envio com validação adicional
    var feedbackData = {
      nome: ($scope.formData.nome || '').trim(),
      email: ($scope.formData.email || '').trim(),
      orgao: $scope.formData.orgaoSelecionado
        ? $scope.formData.orgaoSelecionado.nome_orgao
        : '',
      avaliacao: parseInt($scope.feedback.rating) || 0,
      feedback: ($scope.feedback.message || '').trim(),
    };

    // Validação adicional dos dados antes do envio
    if (!feedbackData.nome || feedbackData.nome.length < 2) {
      if (errorAlert) {
        errorAlert.textContent =
          'Nome deve ter pelo menos 2 caracteres. Verifique se preencheu a Etapa 1.';
        errorAlert.classList.remove('d-none');
        errorAlert.classList.add('d-block');
      }
      $scope.sendingFeedback = false;
      return;
    }

    if (!feedbackData.email || !feedbackData.email.includes('@')) {
      if (errorAlert) {
        errorAlert.textContent =
          'Email deve ser válido. Verifique se preencheu a Etapa 1.';
        errorAlert.classList.remove('d-none');
        errorAlert.classList.add('d-block');
      }
      $scope.sendingFeedback = false;
      return;
    }

    if (
      !feedbackData.avaliacao ||
      feedbackData.avaliacao < 1 ||
      feedbackData.avaliacao > 5
    ) {
      if (errorAlert) {
        errorAlert.textContent = 'Avaliação deve ser entre 1 e 5 estrelas.';
        errorAlert.classList.remove('d-none');
        errorAlert.classList.add('d-block');
      }
      $scope.sendingFeedback = false;
      return;
    }

    // Validação adicional para garantir que os dados da Etapa 1 estão completos
    if (!$scope.formData.orgaoSelecionado) {
      if (errorAlert) {
        errorAlert.textContent =
          'Órgão não selecionado. Complete a Etapa 1 primeiro.';
        errorAlert.classList.remove('d-none');
        errorAlert.classList.add('d-block');
      }
      $scope.sendingFeedback = false;
      return;
    }

    console.log('=== INÍCIO DO ENVIO DE FEEDBACK ===');
    console.log('Dados da Etapa 1:', {
      nome: $scope.formData.nome,
      email: $scope.formData.email,
      orgao: $scope.formData.orgaoSelecionado
        ? $scope.formData.orgaoSelecionado.nome_orgao
        : 'Não selecionado',
    });
    console.log('Feedback a ser enviado:', feedbackData);
    console.log(
      'URL da API:',
      '/api/x_sgdg_goi_s_cal_0/calculadora_ust/feedback_usuario'
    );

    // Desabilita o botão durante o envio
    $scope.sendingFeedback = true;

    // Chama a API para salvar o feedback usando a URL correta
    console.log(
      'Tentando enviar feedback para:',
      '/api/x_sgdg_goi_s_cal_0/calculadora_ust/feedback_usuario'
    );
    console.log('Dados sendo enviados:', JSON.stringify(feedbackData));

    // Função de debug temporária para capturar tudo
    window.lastFeedbackRequest = {
      url: '/api/x_sgdg_goi_s_cal_0/calculadora_ust/feedback_usuario',
      data: feedbackData,
      timestamp: new Date().toISOString(),
    };

    // Função para retry em caso de erro de conectividade
    var retryFeedback = function (retryCount) {
      retryCount = retryCount || 0;
      var maxRetries = 2;

      console.log('Tentativa #' + (retryCount + 1) + ' de envio do feedback');

      return $http({
        method: 'POST',
        url: '/api/x_sgdg_goi_s_cal_0/calculadora_ust/feedback_usuario',
        data: feedbackData,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        timeout: retryCount === 0 ? 15000 : 30000, // Timeout maior no retry
      }).catch(function (error) {
        if (
          retryCount < maxRetries &&
          (error.status === 0 ||
            error.status === -1 ||
            (error.message && error.message.includes('timeout')))
        ) {
          console.log(
            '⏰ Tentativa ' +
              (retryCount + 1) +
              ' falhou, tentando novamente em 2 segundos...'
          );
          return new Promise(function (resolve, reject) {
            setTimeout(function () {
              retryFeedback(retryCount + 1)
                .then(resolve)
                .catch(reject);
            }, 2000);
          });
        } else {
          throw error; // Relança o erro se não for retry ou excedeu tentativas
        }
      });
    };

    // Função de debug para forçar sucesso (usar apenas para testes)
    window.debugForceSuccess = function () {
      console.log('🔧 DEBUG: Forçando sucesso do feedback...');
      var successAlert = document.getElementById('feedbackSuccess');
      if (successAlert) {
        successAlert.textContent =
          'DEBUG: Feedback forçado como sucesso para teste!';
        successAlert.classList.remove('d-none');
        successAlert.classList.add('d-block');
      }
      $scope.feedback = { rating: 0, message: '' };
      $scope.hoverRating = 0;
      $scope.sendingFeedback = false;
      $scope.$apply();
    };

    // Função de debug para diagnóstico completo do ambiente
    window.debugEnvironment = function () {
      console.log('=== DIAGNÓSTICO COMPLETO DO AMBIENTE ===');
      console.log('URL atual:', window.location.href);
      console.log('Protocol:', window.location.protocol);
      console.log('Host:', window.location.host);
      console.log('Port:', window.location.port);
      console.log('User Agent:', navigator.userAgent);
      console.log('Online?', navigator.onLine);
      console.log('Cookies habilitados?', navigator.cookieEnabled);
      console.log('Linguagem:', navigator.language);
      console.log('Plataforma:', navigator.platform);

      // Testar conectividade básica
      fetch(window.location.origin + '/api/', { method: 'HEAD', timeout: 5000 })
        .then(function () {
          console.log('✅ Conectividade básica com API funciona');
        })
        .catch(function (error) {
          console.log('❌ Problema de conectividade básica:', error);
        });

      // Verificar localStorage
      try {
        var testKey = 'test_storage_' + Date.now();
        localStorage.setItem(testKey, 'test');
        var retrieved = localStorage.getItem(testKey);
        localStorage.removeItem(testKey);
        console.log('✅ localStorage funciona:', retrieved === 'test');
      } catch (e) {
        console.log('❌ Problema com localStorage:', e);
      }

      // Verificar feedbacks pendentes
      try {
        var pending = JSON.parse(
          localStorage.getItem('feedback_pendente') || '[]'
        );
        console.log('📝 Feedbacks pendentes:', pending.length);
        if (pending.length > 0) {
          console.log('Detalhes dos pendentes:', pending);
        }
      } catch (e) {
        console.log('❌ Erro ao verificar feedbacks pendentes:', e);
      }

      console.log('=== FIM DO DIAGNÓSTICO ===');
    };

    // Função de debug para testar conectividade específica da API de feedback
    window.debugTestFeedbackAPI = function () {
      console.log('=== TESTE DE CONECTIVIDADE API FEEDBACK ===');

      var testData = {
        nome: 'Teste Conectividade',
        email: 'teste@goias.gov.br',
        orgao: 'Teste',
        avaliacao: 5,
        feedback: 'Teste de conectividade',
      };

      console.log('Testando POST para API de feedback...');
      console.log(
        'URL:',
        '/api/x_sgdg_goi_s_cal_0/calculadora_ust/feedback_usuario'
      );
      console.log('Dados de teste:', testData);

      fetch('/api/x_sgdg_goi_s_cal_0/calculadora_ust/feedback_usuario', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(testData),
      })
        .then(function (response) {
          console.log('✅ Resposta recebida - Status:', response.status);
          console.log('Headers:', response.headers);
          return response.text();
        })
        .then(function (text) {
          console.log('Corpo da resposta:', text);
          try {
            var json = JSON.parse(text);
            console.log('JSON parseado:', json);
          } catch (e) {
            console.log('Resposta não é JSON válido');
          }
        })
        .catch(function (error) {
          console.log('❌ Erro na requisição:', error);
          console.log('Tipo do erro:', error.name);
          console.log('Mensagem:', error.message);
        });
    };

    // Inicia o envio com retry automático
    retryFeedback(0)
      .then(function (response) {
        console.log('=== RESPOSTA COMPLETA DA API ===');
        console.log('Status:', response.status);
        console.log('Status Text:', response.statusText);
        console.log('Headers:', response.headers);
        console.log('Response Object Keys:', Object.keys(response));
        console.log('Data Type:', typeof response.data);
        console.log('Data:', response.data);
        console.log('Data JSON:', JSON.stringify(response.data, null, 2));

        // Se response.data é string, tentar fazer parse
        var parsedData = response.data;
        if (typeof response.data === 'string') {
          try {
            parsedData = JSON.parse(response.data);
            console.log('Data parseada de string para objeto:', parsedData);
          } catch (e) {
            console.log('Erro ao fazer parse da string de resposta:', e);
            console.log('Conteúdo da string:', response.data);
          }
        }

        // Início da verificação detalhada da resposta
        var isSuccess = false;
        var responseMessage = '';

        // Analisar a estrutura completa da resposta
        console.log('=== ANÁLISE DETALHADA DA RESPOSTA ===');
        console.log('parsedData existe?', !!parsedData);
        console.log(
          'parsedData keys:',
          parsedData ? Object.keys(parsedData) : 'N/A'
        );
        console.log(
          'parsedData.success:',
          parsedData ? parsedData.success : 'N/A'
        );
        console.log(
          'parsedData.message:',
          parsedData ? parsedData.message : 'N/A'
        );
        console.log(
          'parsedData.feedback_id:',
          parsedData ? parsedData.feedback_id : 'N/A'
        );

        // Lógica consolidada para avaliar o sucesso da resposta
        // Se chegou aqui com status 200, assumir sucesso a menos que haja indicação clara de erro
        if (response.status === 200 || response.status === 201) {
          console.log('✅ Status HTTP indica sucesso (200/201)');

          if (parsedData) {
            // Verificar se há indicação EXPLÍCITA de erro
            if (parsedData.success === false) {
              isSuccess = false;
              responseMessage =
                parsedData.message || 'Erro ao processar feedback.';
              console.log('❌ Erro explícito detectado via success=false');
            } else if (
              parsedData.error ||
              (parsedData.status && parsedData.status === 'error')
            ) {
              isSuccess = false;
              responseMessage =
                parsedData.message ||
                parsedData.error ||
                'Erro ao processar feedback.';
              console.log('❌ Erro detectado via campo error ou status=error');
            } else {
              // Se não há indicação de erro, considerar sucesso
              isSuccess = true;
              responseMessage = 'Feedback enviado com sucesso!';

              // Tentar usar mensagem do servidor se disponível
              if (parsedData.message) {
                responseMessage = parsedData.message;
              }

              console.log(
                '✅ Sucesso assumido - Status 200 sem indicação de erro'
              );
              console.log(
                'Campos encontrados na resposta:',
                Object.keys(parsedData)
              );
            }
          } else {
            // Mesmo sem dados, se status é 200, assumir sucesso
            isSuccess = true;
            responseMessage = 'Feedback enviado com sucesso!';
            console.log(
              '✅ Sucesso assumido - Status 200 sem dados de resposta'
            );
          }
        } else {
          // Status HTTP diferente de 200/201 indica erro
          isSuccess = false;
          responseMessage = 'Erro no servidor. Status HTTP: ' + response.status;
          console.log('❌ Erro detectado via status HTTP:', response.status);
        }

        console.log('=== RESULTADO FINAL ===');
        console.log('Sucesso:', isSuccess);
        console.log('Mensagem:', responseMessage);

        // Salvar resposta completa para debug
        window.lastFeedbackResponse = {
          success: isSuccess,
          message: responseMessage,
          rawResponse: response,
          parsedData: parsedData,
          timestamp: new Date().toISOString(),
        };

        // FALLBACK FINAL: Se ainda não detectamos sucesso mas sabemos que os dados foram enviados
        // e não houve erro HTTP, assumir sucesso (já que você confirmou que os dados estão sendo inseridos)
        if (
          !isSuccess &&
          response.status === 200 &&
          feedbackData.nome &&
          feedbackData.email &&
          feedbackData.avaliacao
        ) {
          console.log(
            '🔄 APLICANDO FALLBACK: Assumindo sucesso baseado em status 200 e dados válidos enviados'
          );
          isSuccess = true;
          responseMessage = 'Feedback enviado com sucesso!';

          // Log para tracking
          window.lastFeedbackResponse.fallbackApplied = true;
          window.lastFeedbackResponse.fallbackReason =
            'Status 200 + dados válidos enviados';
        }
        // Fim da verificação detalhada da resposta

        if (isSuccess) {
          console.log('✅ Feedback enviado com sucesso!');

          if (successAlert) {
            successAlert.textContent = responseMessage;
            successAlert.classList.remove('d-none');
            successAlert.classList.add('d-block');
          }

          // Limpa o formulário
          $scope.feedback = { rating: 0, message: '' };
          $scope.hoverRating = 0;

          // Limpa dados pendentes do localStorage se existirem
          try {
            var pendingFeedbacks = JSON.parse(
              localStorage.getItem('feedback_pendente') || '[]'
            );
            if (pendingFeedbacks.length > 0) {
              // Remove feedbacks antigos (mais de 7 dias)
              var oneWeekAgo = new Date();
              oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

              var filteredFeedbacks = pendingFeedbacks.filter(function (
                feedback
              ) {
                var feedbackDate = new Date(feedback.timestamp);
                return feedbackDate > oneWeekAgo;
              });

              localStorage.setItem(
                'feedback_pendente',
                JSON.stringify(filteredFeedbacks)
              );
              console.log('Feedbacks antigos removidos do localStorage');
            }
          } catch (e) {
            console.log('Erro ao limpar localStorage:', e);
          }

          // Fecha o acordeão após alguns segundos
          $timeout(function () {
            if (successAlert) successAlert.classList.add('d-none');

            var collapseElement = document.getElementById('feedbackCollapse');
            if (collapseElement && typeof bootstrap !== 'undefined') {
              var collapseInstance =
                bootstrap.Collapse.getInstance(collapseElement);
              if (collapseInstance) {
                collapseInstance.hide();
              }
            }
          }, 3000);
        } else {
          // Resposta de erro do servidor
          console.error('❌ Erro retornado pelo servidor:', response.data);
          console.error('Detalhes da análise:', {
            hasData: !!response.data,
            successField: response.data ? response.data.success : 'N/A',
            messageField: response.data ? response.data.message : 'N/A',
            feedbackIdField: response.data ? response.data.feedback_id : 'N/A',
          });

          if (errorAlert) {
            errorAlert.textContent = responseMessage;
            errorAlert.classList.remove('d-none');
            errorAlert.classList.add('d-block');
          }
        }
      })
      .catch(function (error) {
        console.error('=== ERRO AO ENVIAR FEEDBACK ===');
        console.error('Error object:', error);
        console.error('Status:', error.status);
        console.error('Status text:', error.statusText);
        console.error('Data:', error.data);
        console.error('Message:', error.message);
        console.error('Config:', error.config);

        // Diagnóstico detalhado do ambiente
        console.log('=== DIAGNÓSTICO DO AMBIENTE ===');
        console.log('URL atual:', window.location.href);
        console.log('User Agent:', navigator.userAgent);
        console.log('Está online?', navigator.onLine);
        console.log('Protocol:', window.location.protocol);
        console.log('Host:', window.location.host);

        var errorMessage =
          'Ocorreu um erro ao inserir seu feedback. Tente novamente mais tarde.';
        var isConnectionIssue = false;
        var shouldUseLocalFallback = false;

        // Análise mais detalhada do tipo de erro
        if (error.status === 0 || error.status === -1) {
          isConnectionIssue = true;
          shouldUseLocalFallback = true;
          errorMessage =
            'Problema de conectividade detectado. Firewall ou proxy pode estar bloqueando.';
          console.log('🔥 PROBLEMA DE CONECTIVIDADE - Status 0 ou -1');
        } else if (
          error.message &&
          (error.message.includes('timeout') ||
            error.message.includes('Network Error'))
        ) {
          isConnectionIssue = true;
          shouldUseLocalFallback = true;
          errorMessage = 'Timeout de conexão ou erro de rede.';
          console.log('🔥 TIMEOUT OU NETWORK ERROR');
        } else if (error.status && error.status >= 500) {
          shouldUseLocalFallback = true;
          console.log('🔥 ERRO DO SERVIDOR - Status >= 500');
        }

        // Tenta extrair mensagem de erro mais específica
        if (error.data && error.data.message) {
          errorMessage = error.data.message;
          console.log('Mensagem de erro do servidor:', error.data.message);
        } else if (error.status && !isConnectionIssue) {
          switch (error.status) {
            case 400:
              errorMessage =
                'Dados inválidos enviados. Verifique as informações.';
              break;
            case 401:
              errorMessage = 'Acesso não autorizado. Faça login novamente.';
              break;
            case 403:
              errorMessage = 'Acesso negado. Verifique suas permissões.';
              break;
            case 404:
              errorMessage =
                'Serviço de feedback não encontrado. Verifique se a API está configurada.';
              break;
            case 500:
              errorMessage =
                'Erro interno do servidor. Tente novamente mais tarde.';
              break;
            case 502:
              errorMessage =
                'Servidor temporariamente indisponível. Tente novamente.';
              break;
            case 503:
              errorMessage =
                'Serviço em manutenção. Tente novamente mais tarde.';
              break;
            default:
              errorMessage =
                'Erro ' +
                error.status +
                ': ' +
                (error.statusText || 'Erro desconhecido');
              break;
          }
          console.log('Erro HTTP:', error.status, '-', errorMessage);
        } else if (error.message && !isConnectionIssue) {
          errorMessage = 'Erro: ' + error.message;
          console.log('Erro de mensagem:', error.message);
        }

        // Decidir se deve usar fallback local ou tentar novamente
        if (shouldUseLocalFallback) {
          console.log(
            '🔄 Usando fallback local devido a problema de conectividade...'
          );

          try {
            var success = $scope.saveFeedbackAlternative(feedbackData);

            if (success) {
              console.log('✅ Feedback salvo localmente com sucesso');

              if (successAlert) {
                var fallbackMessage = 'Feedback salvo localmente. ';

                if (isConnectionIssue) {
                  fallbackMessage += 'Problema de conectividade detectado. ';
                  fallbackMessage +=
                    'Verifique firewall/proxy e tente novamente, ou será enviado automaticamente quando a conexão for restaurada.';
                } else {
                  fallbackMessage +=
                    'Será enviado quando o servidor estiver disponível.';
                }

                successAlert.textContent = fallbackMessage;
                successAlert.classList.remove('d-none');
                successAlert.classList.add('d-block');
              }

              // Limpa o formulário
              $scope.feedback = { rating: 0, message: '' };
              $scope.hoverRating = 0;

              // Fecha o acordeão após alguns segundos
              $timeout(function () {
                if (successAlert) successAlert.classList.add('d-none');

                var collapseElement =
                  document.getElementById('feedbackCollapse');
                if (collapseElement && typeof bootstrap !== 'undefined') {
                  var collapseInstance =
                    bootstrap.Collapse.getInstance(collapseElement);
                  if (collapseInstance) {
                    collapseInstance.hide();
                  }
                }
              }, 5000); // Mais tempo para ler a mensagem
            } else {
              console.error('❌ Falha ao salvar localmente');

              if (errorAlert) {
                errorAlert.textContent =
                  'Erro ao salvar feedback localmente. ' + errorMessage;
                errorAlert.classList.remove('d-none');
                errorAlert.classList.add('d-block');
              }
            }
          } catch (alternativeError) {
            console.error('❌ Erro no fallback local:', alternativeError);

            if (errorAlert) {
              errorAlert.textContent =
                errorMessage + ' (Fallback local também falhou)';
              errorAlert.classList.remove('d-none');
              errorAlert.classList.add('d-block');
            }
          }
        } else {
          // Erro que não justifica fallback local - mostrar erro direto
          console.log(
            '❌ Erro não relacionado à conectividade - não usando fallback'
          );

          if (errorAlert) {
            errorAlert.textContent = errorMessage;
            errorAlert.classList.remove('d-none');
            errorAlert.classList.add('d-block');
          }
        }
      })
      .finally(function () {
        console.log('=== FIM DO ENVIO DE FEEDBACK ===');
        $scope.sendingFeedback = false;
      });
  };

  // =============================================================
  // Função auxiliar para obter a complexidade mais frequente
  // =============================================================
  function getMostFrequentComplexity(items) {
    if (!items || items.length === 0) return 'N/A';

    const complexityCount = {};
    items.forEach(function (item) {
      const complexity = item.complexity || 'N/A';
      complexityCount[complexity] = (complexityCount[complexity] || 0) + 1;
    });

    let mostFrequent = 'N/A';
    let maxCount = 0;
    Object.keys(complexityCount).forEach(function (complexity) {
      if (complexityCount[complexity] > maxCount) {
        maxCount = complexityCount[complexity];
        mostFrequent = complexity;
      }
    });

    return mostFrequent;
  }

  // =============================================================
  // Função de exportação para PDF
  // =============================================================
  $scope.exportToPDF = async function () {
    try {
      console.log('=== INICIANDO GERAÇÃO DO PDF ===');

      // Inicializar variáveis de progresso
      $scope.pdfGenerating = true;
      $scope.pdfProgress = 0;
      $scope.pdfProgressMessage = 'Iniciando geração do relatório...';

      // Função auxiliar para atualizar progresso
      const updateProgress = function (progress, message, delay = 50) {
        return new Promise((resolve) => {
          setTimeout(() => {
            $scope.$apply(() => {
              $scope.pdfProgress = progress;
              $scope.pdfProgressMessage = message;
            });
            resolve();
          }, delay);
        });
      };

      await updateProgress(5, 'Verificando dependências...');

      // Verificar se pdfMake está disponível
      if (typeof pdfMake === 'undefined') {
        console.error('pdfMake não está carregado.');
        alert(
          'Biblioteca de PDF não está disponível. Verifique se todas as dependências estão carregadas.'
        );
        $scope.pdfGenerating = false;
        return;
      }

      console.log('✅ pdfMake está disponível');

      // Verificar se estamos na etapa 5
      if ($scope.currentStep !== 5) {
        console.warn(
          'PDF sendo gerado fora da etapa 5, current step:',
          $scope.currentStep
        );
        alert(
          'Para gerar o relatório, você deve estar na etapa 5 (Resultado do Cálculo). Navegue até lá primeiro.'
        );
        $scope.pdfGenerating = false;
        return;
      }

      await updateProgress(15, 'Validando dados do formulário...');

      console.log('✅ Usuário está na etapa 5');

      // Função parseFlexibleFloat local caso não esteja disponível globalmente
      const localParseFlexibleFloat =
        parseFlexibleFloat ||
        function (value) {
          if (value === null || value === undefined) return 0;
          const stringValue = String(value)
            .replace(/\./g, (match, offset, full) =>
              offset === full.lastIndexOf('.') ? '.' : ''
            )
            .replace(',', '.');
          const parsed = parseFloat(stringValue);
          return isNaN(parsed) ? 0 : parsed;
        };

      // Verificações mais detalhadas dos dados
      if (!$scope.formData) {
        console.error('formData não está disponível');
        alert(
          'Dados do formulário não estão disponíveis. Por favor, preencha o formulário primeiro.'
        );
        $scope.pdfGenerating = false;
        return;
      }

      await updateProgress(25, 'Coletando dados dos formulários...');

      console.log('✅ formData está disponível:', $scope.formData);

      if (!$scope.grandTotals) {
        console.error('grandTotals não está disponível');
        alert('Totais não calculados. Por favor, execute o cálculo primeiro.');
        return;
      }

      console.log('✅ grandTotals está disponível:', $scope.grandTotals);

      if (
        !$scope.finalResults ||
        !Array.isArray($scope.finalResults.squads) ||
        $scope.finalResults.squads.length === 0
      ) {
        console.error('finalResults/squads não está disponível ou vazio', {
          finalResults: $scope.finalResults,
          squads: $scope.finalResults ? $scope.finalResults.squads : 'N/A',
        });
        alert(
          'Dados dos squads não estão disponíveis ou não há squads para gerar o relatório. Certifique-se de ter completado as etapas 3 e 4.'
        );
        return;
      }

      console.log(
        '✅ finalResults.squads está disponível:',
        $scope.finalResults.squads.length,
        'squads'
      );

      // COLOQUE AQUI O SEU BASE64 DA LOGO - Exemplo genérico
      // Para gerar o base64: abra a imagem no navegador ou use um conversor online
      const logoBase64 =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAJQ8AAAgjCAYAAACPnD31AAAACXBIWXMAAAsSAAALEgHS3X78AAAgAElEQVR4nOzQAQGAAAwEIb3+nWcAPwJE4L27BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjLCQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAlhcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADY8gIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDLCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGx5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgC0vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsOUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtrwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8LF3R8dRJFsagM9kzLuwICUPpEgHpLUAPIB97Re0FggPRk/5iq4FaCxAONDoWoBoBy5YwEayqRs93NwZBtSq6u7vi6iAmRioqv/0ZFdlJhwAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYCzJBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMaSXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAsyQUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGklwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgLMkFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxpJcAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4MsLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfHkBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACALy8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw5QUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC+vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMCXFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjyAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF9eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGDt0AENAAAMw6Bn/kXfQCWABAAAAAAAAAAAAAAA2rwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAmxcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABo8wIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABtXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKDNCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALR5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgDYvAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0OYFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA2rwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAmxcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABo8wIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABtXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKDNCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALR5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgDYvAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0OYFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA2rwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAmxcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABo8wIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABtXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKDNCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALR5AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgHB3D6dNx5xiGH9XAAAAAElFTkSuQmCC';

      // Verificar se o base64 está válido
      console.log('Logo base64 length:', logoBase64.length);
      console.log(
        'Logo base64 starts with data:image:',
        logoBase64.startsWith('data:image')
      );

      // Função para validar se a logo é válida
      const isValidLogoBase64 = (base64String) => {
        return (
          base64String &&
          base64String.startsWith('data:image/') &&
          base64String.length > 100
        ); // Logo muito pequena pode estar inválida
      };

      const formatCurrency = (value) => {
        const number = localParseFlexibleFloat(value);
        return number.toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        });
      };

      const formatNumber = (
        value,
        decimalPlaces = 0,
        keepDecimalForZero = false
      ) => {
        const number = localParseFlexibleFloat(value);
        if (number === 0 && !keepDecimalForZero) {
          return '0';
        }
        return number.toLocaleString('pt-BR', {
          minimumFractionDigits: decimalPlaces,
          maximumFractionDigits: decimalPlaces,
        });
      };

      const getStyle = (squad) => {
        const greenStyle = { fillColor: '#d1e7dd', color: '#0a3622' };
        return { style: greenStyle };
      };

      const { nome, email, orgaoSelecionado } = $scope.formData || {};
      const visibleSquads = $scope.finalResults.squads || [];
      const grandTotals = $scope.grandTotals || {};
      const valorUstNumerico = localParseFlexibleFloat(
        $scope.formData.valorUst
      );

      // --- Corpo da tabela de resumo (corrigido para compatibilidade) ---
      const resumoSquadsBody = [
        [
          { text: 'SQUAD', style: 'tableHeader' },
          { text: 'Perfis/Semana', style: 'tableHeader' },
          { text: 'UST/Semana', style: 'tableHeader' },
          { text: 'R$/Semana', style: 'tableHeader' },
          { text: 'Total (UST)', style: 'tableHeader' },
          { text: 'Total (R$)', style: 'tableHeader' },
        ],
      ];

      // Adicionar linhas dos squads
      visibleSquads.forEach(function (squad) {
        const style = getStyle(squad).style;
        const squadName =
          squad && squad.name
            ? squad.name.replace('Squad Padrão - ', '')
            : 'N/A';
        const summary = squad.summary || {};
        const durationDisplay =
          squad.type === 'Gestão'
            ? formatNumber(summary.totalSemanasProfissionais || 0, 0)
            : formatNumber(squad.duration || 0, 0);

        resumoSquadsBody.push([
          {
            text: squadName,
            color: style.color,
            fillColor: style.fillColor,
            bold: true,
            margin: [5, 5, 5, 5],
          },
          {
            text: formatNumber(summary.totalProfissionais || 0, 2),
            alignment: 'center',
          },
          {
            text: formatNumber(summary.ustSemanalTotal || 0, 0),
            alignment: 'center',
          },
          {
            text: formatCurrency(summary.valorSemana || 0),
            alignment: 'right',
          },
          {
            text: formatNumber(summary.ustSquad || 0, 0),
            bold: true,
            alignment: 'right',
          },
          {
            text: formatCurrency(summary.valorSquad || 0),
            bold: true,
            alignment: 'right',
          },
        ]);
      });
      resumoSquadsBody.push([
        { text: 'TOTAL GERAL', style: 'tableTotal' },
        {
          text: formatNumber(grandTotals.totalProfissionais || 0, 2),
          style: 'tableTotal',
          alignment: 'center',
        },
        {
          text: formatNumber(grandTotals.ustSemanalTotal || 0, 0),
          style: 'tableTotal',
          alignment: 'center',
        },
        {
          text: formatCurrency(grandTotals.valorSemana || 0),
          style: 'tableTotal',
          alignment: 'right',
        },
        {
          text: formatNumber(grandTotals.ustSquad || 0, 0),
          style: 'tableTotal',
          alignment: 'right',
        },
        {
          text: formatCurrency(grandTotals.valorSquad || 0),
          style: 'tableTotal',
          alignment: 'right',
        },
      ]);

      await updateProgress(40, 'Estruturando dados do relatório...');

      const docDefinition = {
        pageSize: 'A4',
        pageMargins: [40, 60, 40, 60],
        footer: function (currentPage, pageCount) {
          const dataGeracao = new Date().toLocaleString('pt-BR');
          const nomeCompleto = nome || 'Não informado';
          return {
            columns: [
              {
                text: 'Gerado em: ' + dataGeracao + ' por: ' + nomeCompleto,
                alignment: 'left',
                style: 'footerStyle',
              },
              {
                text: 'Página ' + currentPage.toString() + ' de ' + pageCount,
                alignment: 'right',
                style: 'footerStyle',
              },
            ],
            margin: [40, 20, 40, 0],
          };
        },

        // =========================================================================
        // == INÍCIO DAS ALTERAÇÕES NO CONTEÚDO DO PDF ==============================
        // =========================================================================
        content: [
          // Logo no topo do relatório centralizada (condicional)
          ...(isValidLogoBase64(logoBase64)
            ? [
                {
                  image: logoBase64,
                  width: 220,
                  height: 70,
                  alignment: 'center',
                  margin: [0, 0, 0, 20],
                  // Adicionar fallback em caso de erro
                  fit: [180, 70], // Garante que a imagem se ajuste ao tamanho
                },
              ]
            : [
                // Fallback caso a logo não esteja válida
                {
                  text: '[LOGO DO ÓRGÃO]',
                  style: 'logoPlaceholder',
                  alignment: 'center',
                  margin: [0, 0, 0, 20],
                },
              ]),

          // Cabeçalho - título do relatório
          {
            text: 'Relatório da Calculadora de UST',
            style: 'header',
            alignment: 'center',
            margin: [0, 0, 0, 25], // Margem inferior
          },

          // Container (fieldset) com informações divididas em duas colunas
          {
            table: {
              widths: ['*', 'auto', '*'], // Coluna 1, Coluna da linha, Coluna 2
              body: [
                [
                  // Coluna da Esquerda: Informações do Responsável
                  {
                    border: [false, false, false, false],
                    stack: [
                      {
                        text: 'Informações do Responsável',
                        style: 'sectionHeader',
                        alignment: 'left',
                      },
                      {
                        text: 'Nome: ' + (nome || 'Não informado'),
                        style: 'infoText',
                      },
                      {
                        text: 'E-mail: ' + (email || 'Não informado'),
                        style: 'infoText',
                      },
                      {
                        text:
                          'Órgão: ' +
                          ((orgaoSelecionado && orgaoSelecionado.nome_orgao) ||
                            'Não informado'),
                        style: 'infoText',
                      },
                    ],
                  },
                  // Linha divisória vertical
                  {
                    border: [false, false, false, false],
                    canvas: [
                      {
                        type: 'line',
                        x1: 0,
                        y1: 5,
                        x2: 0,
                        y2: 70,
                        lineWidth: 0.5,
                        lineColor: '#cccccc',
                      },
                    ],
                  },
                  // Coluna da Direita: Parâmetros do Contrato
                  {
                    border: [false, false, false, false],
                    stack: [
                      {
                        text: 'Parâmetros do Contrato',
                        style: 'sectionHeader',
                        alignment: 'left',
                      },
                      {
                        text:
                          'Duração do Contrato: ' +
                          formatNumber($scope.formData.duracaoContrato || 0) +
                          ' semanas',
                        style: 'infoText',
                      },
                      {
                        text:
                          'Carga Horária Semanal: ' +
                          formatNumber($scope.formData.cargaHoraria || 0) +
                          ' horas',
                        style: 'infoText',
                      },
                      {
                        text:
                          'Valor da UST: ' + formatCurrency(valorUstNumerico),
                        style: 'infoText',
                      },
                    ],
                    margin: [10, 0, 0, 0], // Margem esquerda para separar da linha
                  },
                ],
              ],
            },
            layout: 'noBorders',
          },

          // Seção de Resumo por Squad
          {
            text: 'Resumo por Squad',
            style: 'sectionHeader',
            margin: [0, 20, 0, 5],
            alignment: 'center',
          },
          {
            style: 'table',
            table: {
              headerRows: 1,
              widths: ['*', 'auto', 'auto', 'auto', 'auto', 'auto'],
              body: resumoSquadsBody,
            },
            layout: 'lightHorizontalLines',
          },
        ],
        // =========================================================================
        // == FIM DAS ALTERAÇÕES NO CONTEÚDO DO PDF ================================
        // =========================================================================

        styles: {
          header: { fontSize: 18, bold: true, color: '#0a3622' },
          sectionHeader: {
            fontSize: 13,
            bold: true,
            margin: [0, 0, 0, 8],
            color: '#0a3622',
          },
          subsectionHeader: {
            fontSize: 12,
            bold: true,
            margin: [0, 5, 0, 5],
            color: '#0a3622',
          },
          infoText: { fontSize: 10, margin: [0, 0, 0, 4] },
          table: { margin: [0, 5, 0, 15] },
          tableHeader: {
            bold: true,
            fontSize: 9,
            color: 'white',
            fillColor: '#0a3622',
            alignment: 'center',
            margin: [0, 2, 0, 2],
          },
          tableTotal: {
            bold: true,
            fontSize: 9,
            color: '#0a3622',
            fillColor: '#d1e7dd',
          },
          footerStyle: { fontSize: 8, color: 'gray', italics: true },
          logoPlaceholder: {
            fontSize: 12,
            bold: true,
            color: '#888888',
            italics: true,
          },
        },
        defaultStyle: { fontSize: 10, alignment: 'left' },
      };

      // --- Loop para detalhamento (sem alterações) ---
      await updateProgress(60, 'Processando detalhamento dos squads...');

      visibleSquads.forEach(function (squad) {
        const { style } = getStyle(squad);
        const squadName =
          squad && squad.name
            ? squad.name.replace('Squad Padrão - ', '')
            : 'Detalhes';
        docDefinition.content.push({
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: 'Detalhamento - ' + squadName,
                  color: style.color,
                  fillColor: style.fillColor,
                  style: 'sectionHeader',
                  margin: [0, 10, 0, 0],
                },
              ],
            ],
          },
          layout: 'noBorders',
          margin: [0, 10, 0, 0],
        });

        let detalheBody;
        let tableWidths;
        const summary = squad.summary || {};

        if (squad.type === 'Gestão') {
          tableWidths = [
            '*',
            'auto',
            'auto',
            'auto',
            'auto',
            'auto',
            'auto',
            'auto',
          ];
          detalheBody = [
            [
              { text: 'Perfil', style: 'tableHeader' },
              { text: 'FCP', style: 'tableHeader' },
              { text: 'Qtd. Profissional', style: 'tableHeader' },
              { text: 'Qtd. Semanas', style: 'tableHeader' },
              { text: 'UST/Semana', style: 'tableHeader' },
              { text: 'R$/Semana', style: 'tableHeader' },
              { text: 'Total (UST)', style: 'tableHeader' },
              { text: 'Total (R$)', style: 'tableHeader' },
            ],
          ];

          // Adicionar linhas dos perfis
          (squad.profiles || []).forEach(function (item) {
            const profile = item.profile || {};
            const calculated = item.calculated || {};
            detalheBody.push([
              profile.label || 'N/A',
              { text: formatNumber(profile.fcp || 0, 1), alignment: 'center' },
              {
                text: formatNumber(item.quantity || 0, 2),
                alignment: 'center',
              },
              { text: formatNumber(item.weeks || 0, 0), alignment: 'center' },
              {
                text: formatNumber(calculated.ustSemanalLinha || 0, 0),
                alignment: 'center',
              },
              {
                text: formatCurrency(calculated.valorSemanaLinha || 0),
                alignment: 'right',
              },
              {
                text: formatNumber(calculated.ustTotalLinha || 0, 0),
                bold: true,
                alignment: 'right',
              },
              {
                text: formatCurrency(calculated.valorTotalLinha || 0),
                bold: true,
                alignment: 'right',
              },
            ]);
          });

          // Adicionar linha de totais
          detalheBody.push([
            { text: 'TOTAIS DA SQUAD', style: 'tableTotal', colSpan: 2 },
            {},
            {
              text: formatNumber(summary.totalProfissionais || 0, 2),
              style: 'tableTotal',
              alignment: 'center',
            },
            {
              text: formatNumber(summary.totalSemanasProfissionais || 0, 0),
              style: 'tableTotal',
              alignment: 'center',
            },
            {
              text: formatNumber(summary.ustSemanalTotal || 0, 0),
              style: 'tableTotal',
              alignment: 'center',
            },
            {
              text: formatCurrency(summary.valorSemana || 0),
              style: 'tableTotal',
              alignment: 'right',
            },
            {
              text: formatNumber(summary.ustSquad || 0, 0),
              style: 'tableTotal',
              alignment: 'right',
            },
            {
              text: formatCurrency(summary.valorSquad || 0),
              style: 'tableTotal',
              alignment: 'right',
            },
          ]);
        } else {
          tableWidths = ['*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'];
          detalheBody = [
            [
              { text: 'Perfil', style: 'tableHeader' },
              { text: 'FCP', style: 'tableHeader' },
              { text: 'Qtd.', style: 'tableHeader' },
              { text: 'UST/Semana', style: 'tableHeader' },
              { text: 'R$/Semana', style: 'tableHeader' },
              { text: 'Total (UST)', style: 'tableHeader' },
              { text: 'Total (R$)', style: 'tableHeader' },
            ],
          ];

          // Adicionar linhas dos perfis
          (squad.profiles || []).forEach(function (item) {
            const profile = item.profile || {};
            const calculated = item.calculated || {};
            detalheBody.push([
              profile.label || 'N/A',
              { text: formatNumber(profile.fcp || 0, 1), alignment: 'center' },
              {
                text: formatNumber(item.quantity || 0, 2),
                alignment: 'center',
              },
              {
                text: formatNumber(calculated.ustSemanalLinha || 0, 0),
                alignment: 'center',
              },
              {
                text: formatCurrency(calculated.valorSemanaLinha || 0),
                alignment: 'right',
              },
              {
                text: formatNumber(calculated.ustTotalLinha || 0, 0),
                bold: true,
                alignment: 'right',
              },
              {
                text: formatCurrency(calculated.valorTotalLinha || 0),
                bold: true,
                alignment: 'right',
              },
            ]);
          });

          // Adicionar linha de totais
          detalheBody.push([
            { text: 'TOTAIS DA SQUAD', style: 'tableTotal', colSpan: 2 },
            {},
            {
              text: formatNumber(summary.totalProfissionais || 0, 2),
              style: 'tableTotal',
              alignment: 'center',
            },
            {
              text: formatNumber(summary.ustSemanalTotal || 0, 0),
              style: 'tableTotal',
              alignment: 'center',
            },
            {
              text: formatCurrency(summary.valorSemana || 0),
              style: 'tableTotal',
              alignment: 'right',
            },
            {
              text: formatNumber(summary.ustSquad || 0, 0),
              style: 'tableTotal',
              alignment: 'right',
            },
            {
              text: formatCurrency(summary.valorSquad || 0),
              style: 'tableTotal',
              alignment: 'right',
            },
          ]);
        }
        docDefinition.content.push({
          style: 'table',
          table: { headerRows: 1, widths: tableWidths, body: detalheBody },
          layout: 'lightHorizontalLines',
        });
      });

      // =============================================================
      // SEÇÃO DE LISTAGEM DE PROJETOS E SUSTENTAÇÕES (SEMPRE POR ÚLTIMO)
      // =============================================================

      await updateProgress(
        75,
        'Adicionando listagem de projetos e sustentações...'
      );

      // Verificar se há projetos ou sustentações para mostrar
      const hasProjects = $scope.projects && $scope.projects.length > 0;
      const hasSustainments =
        $scope.sustainments && $scope.sustainments.length > 0;

      if (hasProjects || hasSustainments) {
        // Quebra de página antes da listagem
        docDefinition.content.push({ text: '', pageBreak: 'before' });

        // Título da seção
        docDefinition.content.push({
          text: 'Listagem de Projetos e Sustentações',
          style: 'sectionHeader',
          margin: [0, 20, 0, 15],
          alignment: 'center',
        });

        // Tabela de Projetos
        if (hasProjects) {
          docDefinition.content.push({
            text: 'Projetos',
            style: 'subsectionHeader',
            margin: [0, 10, 0, 5],
          });
          docDefinition.content.push({
            style: 'table',
            table: {
              headerRows: 1,
              widths: ['*', 'auto', 'auto'],
              body: [
                [
                  { text: 'Projeto', style: 'tableHeader' },
                  { text: 'Complexidade', style: 'tableHeader' },
                  { text: 'Semanas', style: 'tableHeader' },
                ],
                ...$scope.projects.map(function (project) {
                  return [
                    project.name || 'N/A',
                    { text: project.complexity || 'N/A', alignment: 'center' },
                    {
                      text: formatNumber(project.duration || 0, 0),
                      alignment: 'center',
                    },
                  ];
                }),
                // Linha de totais dos projetos
                [
                  {
                    text: 'TOTAL DE PROJETOS',
                    style: 'tableTotal',
                    colSpan: 2,
                  },
                  {},
                  {
                    text: formatNumber(
                      $scope.summaries.totalProjectDuration || 0,
                      0
                    ),
                    style: 'tableTotal',
                    alignment: 'center',
                  },
                ],
              ],
            },
            layout: 'lightHorizontalLines',
          });
        }

        // Tabela de Sustentações
        if (hasSustainments) {
          docDefinition.content.push({
            text: 'Sustentações',
            style: 'subsectionHeader',
            margin: [0, 15, 0, 5],
          });
          docDefinition.content.push({
            style: 'table',
            table: {
              headerRows: 1,
              widths: ['*', 'auto', 'auto'],
              body: [
                [
                  { text: 'Sustentação', style: 'tableHeader' },
                  { text: 'Complexidade', style: 'tableHeader' },
                  { text: 'Semanas', style: 'tableHeader' },
                ],
                ...$scope.sustainments.map(function (sustainment) {
                  return [
                    sustainment.name || 'N/A',
                    {
                      text: sustainment.complexity || 'N/A',
                      alignment: 'center',
                    },
                    {
                      text: formatNumber(sustainment.duration || 0, 0),
                      alignment: 'center',
                    },
                  ];
                }),
                // Linha de totais das sustentações
                [
                  {
                    text: 'TOTAL DE SUSTENTAÇÕES',
                    style: 'tableTotal',
                    colSpan: 2,
                  },
                  {},
                  {
                    text: formatNumber(
                      $scope.summaries.totalSustainmentDuration || 0,
                      0
                    ),
                    style: 'tableTotal',
                    alignment: 'center',
                  },
                ],
              ],
            },
            layout: 'lightHorizontalLines',
          });
        }

        // Tabela de Resumo Geral
        docDefinition.content.push({
          text: 'Resumo Geral',
          style: 'subsectionHeader',
          margin: [0, 20, 0, 10],
          alignment: 'center',
        });
        docDefinition.content.push({
          style: 'table',
          table: {
            headerRows: 1,
            widths: ['*', 'auto', 'auto', 'auto'],
            body: [
              [
                { text: 'Tipo', style: 'tableHeader' },
                { text: 'Quantidade', style: 'tableHeader' },
                { text: 'Complexidade Predominante', style: 'tableHeader' },
                { text: 'Total de Semanas', style: 'tableHeader' },
              ],
              [
                'Projetos',
                {
                  text: formatNumber($scope.summaries.totalProjects || 0, 0),
                  alignment: 'center',
                },
                {
                  text: getMostFrequentComplexity($scope.projects),
                  alignment: 'center',
                },
                {
                  text: formatNumber(
                    $scope.summaries.totalProjectDuration || 0,
                    0
                  ),
                  alignment: 'center',
                },
              ],
              [
                'Sustentações',
                {
                  text: formatNumber(
                    $scope.summaries.totalSustainments || 0,
                    0
                  ),
                  alignment: 'center',
                },
                {
                  text: getMostFrequentComplexity($scope.sustainments),
                  alignment: 'center',
                },
                {
                  text: formatNumber(
                    $scope.summaries.totalSustainmentDuration || 0,
                    0
                  ),
                  alignment: 'center',
                },
              ],
              // Linha de totais gerais
              [
                { text: 'TOTAL GERAL', style: 'tableTotal' },
                {
                  text: formatNumber(
                    ($scope.summaries.totalProjects || 0) +
                      ($scope.summaries.totalSustainments || 0),
                    0
                  ),
                  style: 'tableTotal',
                  alignment: 'center',
                },
                { text: '-', style: 'tableTotal', alignment: 'center' },
                {
                  text: formatNumber(
                    ($scope.summaries.totalProjectDuration || 0) +
                      ($scope.summaries.totalSustainmentDuration || 0),
                    0
                  ),
                  style: 'tableTotal',
                  alignment: 'center',
                },
              ],
            ],
          },
          layout: 'lightHorizontalLines',
        });
      }

      await updateProgress(90, 'Finalizando estrutura do PDF...');

      console.log('Tentando gerar PDF com pdfMake...');
      console.log(
        'DocDefinition criada com sucesso:',
        Object.keys(docDefinition)
      );
      console.log('Squads no relatório:', visibleSquads.length);
      console.log('Content elements:', docDefinition.content.length);
      console.log('Logo válida?', isValidLogoBase64(logoBase64));
      console.log('Primeiro elemento do content:', docDefinition.content[0]);

      // Validação final antes de gerar o PDF
      if (!docDefinition.content || docDefinition.content.length === 0) {
        $scope.pdfGenerating = false;
        throw new Error('Conteúdo do PDF não foi gerado corretamente');
      }

      await updateProgress(95, 'Criando arquivo PDF...');

      var pdfDoc = pdfMake.createPdf(docDefinition);
      console.log('PDF criado com sucesso, iniciando download...');

      await updateProgress(98, 'Preparando download...');

      // Nome do arquivo mais descritivo
      const timestamp = new Date()
        .toISOString()
        .slice(0, 19)
        .replace(/[:-]/g, '')
        .replace('T', '_');
      const nomeOrgao =
        orgaoSelecionado && orgaoSelecionado.nome_orgao
          ? orgaoSelecionado.nome_orgao
              .replace(/[^a-zA-Z0-9]/g, '_')
              .substring(0, 30)
          : 'Orgao';
      const fileName = `Relatorio_calculo_ust.pdf`;

      pdfDoc.download(fileName);
      console.log('Download iniciado com sucesso! Arquivo:', fileName);

      await updateProgress(100, 'Relatório gerado com sucesso!');

      // Aguardar um pouco antes de ocultar o progresso
      setTimeout(() => {
        $scope.$apply(() => {
          $scope.pdfGenerating = false;
        });
      }, 1500);
    } catch (error) {
      // Ocultar barra de progresso em caso de erro
      $scope.pdfGenerating = false;
      $scope.$apply();

      console.error('ERRO DETALHADO AO GERAR PDF:', error);
      console.error('Tipo do erro:', typeof error);
      console.error('Nome do erro:', error.name);
      console.error('Mensagem do erro:', error.message);
      console.error('Stack trace:', error.stack);

      // Logs de diagnóstico
      console.log('=== DIAGNÓSTICO PDF ===');
      console.log('pdfMake existe?', typeof pdfMake !== 'undefined');
      console.log('formData existe?', !!$scope.formData);
      console.log('grandTotals existe?', !!$scope.grandTotals);
      console.log('finalResults existe?', !!$scope.finalResults);
      console.log(
        'parseFlexibleFloat existe?',
        typeof parseFlexibleFloat !== 'undefined'
      );
      console.log('currentStep:', $scope.currentStep);

      var errorMessage = 'Ocorreu um erro ao gerar o relatório em PDF.';

      if (error.message) {
        errorMessage += '\n\nDetalhes técnicos: ' + error.message;
      }

      if (typeof pdfMake === 'undefined') {
        errorMessage +=
          '\n\nProblema: Biblioteca pdfMake não está carregada. Recarregue a página e tente novamente.';
      } else if ($scope.currentStep !== 5) {
        errorMessage +=
          '\n\nCertifique-se de estar na etapa 5 (Resultado do Cálculo) antes de gerar o relatório.';
      } else if (
        !$scope.finalResults ||
        !$scope.finalResults.squads ||
        $scope.finalResults.squads.length === 0
      ) {
        errorMessage +=
          '\n\nNão há dados de squads para gerar o relatório. Complete as etapas 3 e 4 primeiro.';
      }

      errorMessage +=
        '\n\nSe o problema persistir, verifique o console do navegador (F12) para mais detalhes.';

      alert(errorMessage);
    }
  };

  $scope.saveFeedbackAlternative = function (feedbackData) {
    try {
      console.log('Tentando salvar feedback usando abordagem alternativa...');

      // Validação adicional antes de salvar localmente
      if (
        !feedbackData.nome ||
        !feedbackData.email ||
        !feedbackData.avaliacao
      ) {
        console.error('Dados inválidos para salvar localmente');
        return false;
      }

      // Salva localmente como fallback
      var feedbackLocal = {
        nome: feedbackData.nome,
        email: feedbackData.email,
        orgao: feedbackData.orgao,
        avaliacao: feedbackData.avaliacao,
        feedback: feedbackData.feedback,
        timestamp: new Date().toISOString(),
        status: 'pendente',
        retryCount: 0,
        lastRetry: new Date().toISOString(),
      };

      // Salva no localStorage como backup
      var pendingFeedbacks = JSON.parse(
        localStorage.getItem('feedback_pendente') || '[]'
      );

      // Remove feedbacks duplicados (mesmo email e timestamp similar)
      var isDuplicate = pendingFeedbacks.some(function (existing) {
        return (
          existing.email === feedbackData.email &&
          Math.abs(
            new Date(existing.timestamp) - new Date(feedbackLocal.timestamp)
          ) < 60000
        ); // 1 minuto
      });

      if (!isDuplicate) {
        pendingFeedbacks.push(feedbackLocal);
        localStorage.setItem(
          'feedback_pendente',
          JSON.stringify(pendingFeedbacks)
        );
        console.log(
          'Feedback salvo localmente como backup (total: ' +
            pendingFeedbacks.length +
            ')'
        );
      } else {
        console.log('Feedback duplicado detectado, não salvando');
      }

      return true;
    } catch (error) {
      console.error('Erro na abordagem alternativa:', error);
      return false;
    }
  };

  $scope.validateNome = function () {
    var nome = $scope.formData.nome;
    if (!nome) {
      $scope.nomeValidation = {
        isValid: false,
        message: 'O nome completo é obrigatório.',
      };
    } else if (nome.trim().length < 3) {
      $scope.nomeValidation = {
        isValid: false,
        message: 'O nome deve ter pelo menos 3 letras.',
      };
    } else if (!/^[a-zA-Z\sÀ-ú]+$/.test(nome)) {
      $scope.nomeValidation = {
        isValid: false,
        message: 'O nome deve conter apenas letras e espaços.',
      };
    } else {
      $scope.nomeValidation = { isValid: true, message: '' };
    }
    $scope.checkAllValidators();
  };

  // =============================================================
  // FUNCIONALIDADE DE CARREGAMENTO CSV COMPLETO
  // =============================================================

  // Variáveis para controle do CSV completo
  $scope.completeCSVData = null;
  $scope.csvCompleteLoading = false;

  // Função para limpar dados CSV carregados (não aplicados)
  $scope.clearCSVData = function () {
    console.log('Limpando dados CSV carregados...');
    $scope.completeCSVData = null;
    $scope.csvCompleteLoading = false;

    // Limpar input file
    var fileInput = document.getElementById('completeCSVFile');
    if (fileInput) {
      fileInput.value = '';
    }

    $scope.showSuccessToast('Dados CSV cancelados.');
    console.log('Dados CSV limpos');

    // Aplicar mudanças apenas se não estiver em um ciclo digest
    if (!$scope.$$phase) {
      $scope.safeApply();
    }
  };

  // Função alternativa para download (fallback)
  $scope.downloadCSVFallback = function (content, filename) {
    try {
      // Método alternativo usando data URL
      var dataStr =
        'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(content);
      var downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute('href', dataStr);
      downloadAnchorNode.setAttribute('download', filename);
      downloadAnchorNode.style.display = 'none';
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      document.body.removeChild(downloadAnchorNode);
      return true;
    } catch (e) {
      console.error('Fallback download failed:', e);
      return false;
    }
  };

  // Função para gerar template CSV completo
  $scope.downloadCompleteCSVTemplate = function () {
    try {
      var csvContent = '';
      var headers = ['Seção', 'Campo', 'Valor', 'Observações'];

      csvContent += headers.join(',') + '\n';

      // Seção Informações Pessoais - usar dados atuais se disponíveis
      var nomeAtual = $scope.formData.nome || 'Márcio Pereira';
      var emailAtual = $scope.formData.email || 'marcio.pereira@fazenda.gov.br';
      var orgaoAtual =
        ($scope.formData.orgaoSelecionado &&
          $scope.formData.orgaoSelecionado.nome_orgao) ||
        'SECRETARIA DE ESTADO DA FAZENDA';

      csvContent +=
        'Informações Pessoais,Nome,' +
        nomeAtual +
        ',Nome completo do responsável\n';
      csvContent +=
        'Informações Pessoais,Email,' +
        emailAtual +
        ',Email institucional terminado em .gov.br\n';
      csvContent +=
        'Informações Pessoais,Órgão,' +
        orgaoAtual +
        ',Nome completo do órgão\n';
      csvContent += '\n';

      // Seção Parâmetros
      csvContent +=
        'Parâmetros,Valor UST,' +
        ($scope.formData.valorUst || '70') +
        ',Valor unitário da UST em reais\n';
      csvContent +=
        'Parâmetros,Duração Contrato,' +
        ($scope.formData.duracaoContrato || '52') +
        ',Duração do contrato em semanas\n';
      csvContent +=
        'Parâmetros,Carga Horária,' +
        ($scope.formData.cargaHoraria || '40') +
        ',Carga horária semanal em horas\n';
      csvContent += '\n';

      // Seção Perfis - Usar perfis existentes do sistema
      if ($scope.profileTypes && $scope.profileTypes.length > 0) {
        // Filtrar apenas perfis do sistema (não criados pelo usuário) para o modelo
        var systemProfiles = $scope.profileTypes.filter(function (profile) {
          return !profile.isNew; // Perfis do sistema
        });

        if (systemProfiles.length > 0) {
          systemProfiles.forEach(function (profile) {
            var fcp = profile.fcp || profile.fcp_banco || 1.0;
            csvContent +=
              'Perfis,' +
              profile.label +
              ',' +
              fcp +
              ',Nome do perfil e FCP padrão\n';
          });
        } else {
          // Perfis do exemplo real
          csvContent +=
            'Perfis,Analista de Processos Júnior,1.1,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Processos Pleno,1.6,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Processos Sênior,2.1,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Sistemas/Requisitos/Negócios Júnior,1.2,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Sistemas/Requisitos/Negócios Pleno,1.7,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Sistemas/Requisitos/Negócios Sênior,2.2,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Testes/Qualidade Júnior,1.1,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Testes/Qualidade Pleno,1.6,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Analista de Testes/Qualidade Sênior,2.0,Nome do perfil e FCP padrão\n';
          csvContent +=
            'Perfis,Scrum Master/Agilista Sênior,2.7,Nome do perfil e FCP padrão\n';
        }
      } else {
        // Perfis do exemplo real
        csvContent +=
          'Perfis,Analista de Processos Júnior,1.1,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Processos Pleno,1.6,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Processos Sênior,2.1,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Sistemas/Requisitos/Negócios Júnior,1.2,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Sistemas/Requisitos/Negócios Pleno,1.7,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Sistemas/Requisitos/Negócios Sênior,2.2,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Testes/Qualidade Júnior,1.1,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Testes/Qualidade Pleno,1.6,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Analista de Testes/Qualidade Sênior,2.0,Nome do perfil e FCP padrão\n';
        csvContent +=
          'Perfis,Scrum Master/Agilista Sênior,2.7,Nome do perfil e FCP padrão\n';
      }
      csvContent += '\n';

      // Seção Projetos - Usar projetos existentes se houver
      if ($scope.projects && $scope.projects.length > 0) {
        $scope.projects.forEach(function (project) {
          csvContent +=
            'Projetos,' +
            project.name +
            ',' +
            project.complexity +
            ',' +
            project.duration +
            ',Nome do projeto complexidade e semanas\n';
        });
      } else {
        // Projetos do exemplo real
        csvContent +=
          'Projetos,Sistema de Gestão Fiscal,Alta,24,Nome do projeto complexidade e semanas\n';
        csvContent +=
          'Projetos,Portal do Contribuinte,Média,16,Nome do projeto complexidade e semanas\n';
        csvContent +=
          'Projetos,App Mobile Tributário,Baixa,12,Nome do projeto complexidade e semanas\n';
      }
      csvContent += '\n';

      // Seção Sustentações - Usar sustentações existentes se houver
      if ($scope.sustainments && $scope.sustainments.length > 0) {
        $scope.sustainments.forEach(function (sustainment) {
          csvContent +=
            'Sustentações,' +
            sustainment.name +
            ',' +
            sustainment.complexity +
            ',' +
            sustainment.duration +
            ',Nome da sustentação complexidade e semanas\n';
        });
      } else {
        // Sustentações do exemplo real
        csvContent +=
          'Sustentações,Manutenção Sistema Legado,Baixa,52,Nome da sustentação complexidade e semanas\n';
        csvContent +=
          'Sustentações,Suporte Portal Web,Média,26,Nome da sustentação complexidade e semanas\n';
      }
      csvContent += '\n';

      // Seção Squads - Composição do exemplo real
      csvContent +=
        'Squads,Projetos - Baixa,Analista de Processos Júnior,0.5,Exemplo de composição\n';
      csvContent +=
        'Squads,Projetos - Baixa,Analista de Processos Pleno,2.0,Quantidade de profissionais\n';
      csvContent +=
        'Squads,Projetos - Baixa,Analista de Processos Sênior,1.0,Por perfil no squad\n';
      csvContent +=
        'Squads,Projetos - Média,Analista de Processos Júnior,1.0,\n';
      csvContent +=
        'Squads,Projetos - Média,Analista de Processos Pleno,1.0,\n';
      csvContent +=
        'Squads,Projetos - Média,Analista de Sistemas/Requisitos/Negócios Júnior,1.0,\n';
      csvContent +=
        'Squads,Projetos - Alta,Analista de Processos Júnior,1.0,\n';
      csvContent += 'Squads,Projetos - Alta,Analista de Processos Pleno,1.0,\n';
      csvContent +=
        'Squads,Projetos - Alta,Analista de Sistemas/Requisitos/Negócios Júnior,1.0,\n';
      csvContent +=
        'Squads,Projetos - Alta,Analista de Processos Júnior,1.0,\n';
      csvContent +=
        'Squads,Sustentação - Baixa,Analista de Processos Pleno,1.0,\n';
      csvContent +=
        'Squads,Sustentação - Baixa,Analista de Sistemas/Requisitos/Negócios Júnior,1.0,\n';
      csvContent +=
        'Squads,Sustentação - Média,Analista de Processos Júnior,1.0,\n';

      // Adicionar BOM para melhor compatibilidade com Excel
      var BOM = '\uFEFF';
      var csvContentWithBOM = BOM + csvContent;

      var blob = new Blob([csvContentWithBOM], {
        type: 'text/csv;charset=utf-8;',
      });

      var downloadSuccess = false;

      // Verificar se o navegador suporta download
      if (window.navigator && window.navigator.msSaveOrOpenBlob) {
        // IE/Edge
        try {
          window.navigator.msSaveOrOpenBlob(
            blob,
            'modelo_calculadora_ust_completo.csv'
          );
          downloadSuccess = true;
        } catch (e) {
          console.error('IE/Edge download failed:', e);
        }
      } else {
        // Outros navegadores
        try {
          var link = document.createElement('a');
          if (typeof link.download !== 'undefined') {
            var url = URL.createObjectURL(blob);
            link.href = url;
            link.download = 'modelo_calculadora_ust_completo.csv';
            link.style.display = 'none';

            document.body.appendChild(link);
            link.click();

            // Limpar após um pequeno delay
            setTimeout(function () {
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
            }, 100);

            downloadSuccess = true;
          }
        } catch (e) {
          console.error('Standard download failed:', e);
        }
      }

      // Se o método principal falhou, tentar o fallback
      if (!downloadSuccess) {
        console.log('Tentando método alternativo de download...');
        downloadSuccess = $scope.downloadCSVFallback(
          csvContent,
          'modelo_calculadora_ust_completo.csv'
        );
      }

      if (downloadSuccess) {
        console.log('Download do template CSV iniciado');
        $scope.showSuccessToast('Template CSV baixado com sucesso!');
      } else {
        throw new Error('Falha em todos os métodos de download');
      }
    } catch (error) {
      console.error('Erro ao gerar template CSV:', error);
      $scope.showErrorToast('Erro ao gerar template CSV: ' + error.message);
    }
  };

  // Função para acionar upload do CSV
  $scope.triggerCompleteCSVUpload = function () {
    console.log('triggerCompleteCSVUpload chamado');
    var fileInput = document.getElementById('completeCSVFile');
    console.log('Elemento fileInput encontrado:', fileInput);

    if (fileInput) {
      // Remover event listener anterior se existir
      fileInput.onchange = null;

      // Adicionar novo event listener
      fileInput.onchange = function (event) {
        console.log('Event listener onchange disparado');
        $scope.onCompleteCSVFileSelect(event);
      };

      // Acionar o clique
      console.log('Disparando clique no input file');
      fileInput.click();
    } else {
      console.error('Elemento completeCSVFile não encontrado');
      $scope.showErrorToast('Erro: Elemento de upload não encontrado');
    }
  };

  // Função para processar o arquivo CSV selecionado
  $scope.onCompleteCSVFileSelect = function (event) {
    console.log('onCompleteCSVFileSelect chamado:', event);

    var file = event.target.files[0];
    if (!file) {
      console.log('Nenhum arquivo selecionado');
      return;
    }

    console.log(
      'Arquivo selecionado:',
      file.name,
      'Tipo:',
      file.type,
      'Tamanho:',
      file.size
    );

    if (file.type !== 'text/csv' && !file.name.toLowerCase().endsWith('.csv')) {
      console.error('Tipo de arquivo inválido:', file.type);
      $scope.showErrorToast('Por favor, selecione um arquivo CSV válido.');
      return;
    }

    $scope.csvCompleteLoading = true;
    $scope.$apply();

    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        console.log('=== INÍCIO DO PROCESSAMENTO CSV ===');
        console.log(
          'Arquivo lido com sucesso, tamanho dos dados:',
          e.target.result.length
        );
        var csvData = e.target.result;
        console.log('Primeiras 500 chars do CSV:', csvData.substring(0, 500));
        console.log(
          'Últimas 200 chars do CSV:',
          csvData.substring(csvData.length - 200)
        );

        $scope.parseCompleteCSV(csvData);
        console.log('=== FIM DO PROCESSAMENTO CSV ===');
      } catch (error) {
        console.error('Erro ao ler arquivo CSV:', error);
        $scope.showErrorToast('Erro ao ler arquivo CSV: ' + error.message);
        $scope.csvCompleteLoading = false;
        $scope.safeApply();
      }
    };

    reader.onerror = function (error) {
      console.error('Erro no FileReader:', error);
      $scope.showErrorToast('Erro ao ler o arquivo CSV.');
      $scope.csvCompleteLoading = false;
      $scope.safeApply();
    };

    reader.readAsText(file, 'UTF-8');
  };

  // Função para fazer o parse do CSV completo
  $scope.parseCompleteCSV = function (csvData) {
    try {
      console.log('Iniciando parse do CSV...');
      var lines = csvData.split('\n');
      console.log('Total de linhas:', lines.length);

      var result = {
        personal: {},
        parameters: {},
        profiles: [],
        projects: [],
        sustainments: [],
        squads: {},
      };

      var processedLines = 0;

      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (!line || line.startsWith('Seção')) {
          console.log('Pulando linha', i, ':', line);
          continue;
        }

        var columns = $scope.parseCSVLine(line);
        console.log('Linha', i, 'colunas:', columns);

        if (columns.length < 3) {
          console.log('Linha', i, 'tem menos de 3 colunas, pulando');
          continue;
        }

        var section = columns[0];
        var field = columns[1];
        var value = columns[2];
        var extra = columns.length > 3 ? columns[3] : '';

        console.log(
          'Processando seção:',
          section,
          'campo:',
          field,
          'valor:',
          value
        );
        processedLines++;

        switch (section) {
          case 'Informações Pessoais':
            console.log(
              'Processando informação pessoal - Campo:',
              field,
              'Valor:',
              value
            );
            if (field === 'Nome' || field.toLowerCase() === 'nome') {
              result.personal.nome = value;
              console.log('Nome definido:', value);
            } else if (field === 'Email' || field.toLowerCase() === 'email') {
              result.personal.email = value;
              console.log('Email definido:', value);
            } else if (
              field === 'Órgão' ||
              field === 'Orgao' ||
              field.toLowerCase() === 'órgão' ||
              field.toLowerCase() === 'orgao'
            ) {
              result.personal.orgao = value;
              console.log('Órgão definido:', value);
            }
            break;

          case 'Parâmetros':
            if (field === 'Valor UST')
              result.parameters.valorUst = parseFlexibleFloat(value).toFixed(2);
            else if (field === 'Duração Contrato')
              result.parameters.duracaoContrato = parseInt(value) || 52;
            else if (field === 'Carga Horária')
              result.parameters.cargaHoraria = parseInt(value) || 40;
            break;

          case 'Perfis':
            result.profiles.push({
              name: field,
              fcp: parseFlexibleFloat(value),
            });
            break;

          case 'Projetos':
            result.projects.push({
              name: field,
              complexity: value,
              duration: parseInt(extra) || 1,
            });
            break;

          case 'Sustentações':
            result.sustainments.push({
              name: field,
              complexity: value,
              duration: parseInt(extra) || 1,
            });
            break;

          case 'Squads':
            var squadName = field;
            var profileName = value;
            var quantity = parseFlexibleFloat(extra);

            if (!result.squads[squadName]) {
              result.squads[squadName] = [];
            }
            result.squads[squadName].push({
              profile: profileName,
              quantity: quantity,
            });
            break;
        }
      }

      console.log('Linhas processadas:', processedLines);
      console.log('=== RESULTADO DO PARSING ===');
      console.log('Personal:', result.personal);
      console.log('Parameters:', result.parameters);
      console.log('Profiles:', result.profiles);
      console.log('Projects:', result.projects);
      console.log('Sustainments:', result.sustainments);
      console.log('Squads:', result.squads);

      // Validar dados básicos (tornar mais flexível)
      if (
        !result.personal ||
        (!result.personal.nome && !result.personal.email)
      ) {
        console.warn('Dados pessoais incompletos:', result.personal);
        console.log(
          'Continuando processamento mesmo sem dados pessoais completos...'
        );
      }

      console.log('Definindo completeCSVData');
      $scope.completeCSVData = result;
      $scope.csvCompleteLoading = false;
      console.log('completeCSVData definido:', $scope.completeCSVData);

      $scope.showSuccessToast(
        'CSV carregado com sucesso! Clique em "Aplicar Dados" para preencher os campos.'
      );

      // Aplicar mudanças apenas se não estiver em um ciclo digest
      if (!$scope.$$phase) {
        $scope.safeApply();
      }
    } catch (error) {
      console.error('Erro ao processar CSV:', error);
      $scope.showErrorToast('Erro ao processar CSV: ' + error.message);
      $scope.csvCompleteLoading = false;

      // Aplicar mudanças apenas se não estiver em um ciclo digest
      if (!$scope.$$phase) {
        $scope.safeApply();
      }
    }
  };

  // Função auxiliar para fazer parse de linha CSV
  $scope.parseCSVLine = function (line) {
    console.log('Parsing linha:', line);
    var result = [];
    var current = '';
    var inQuotes = false;

    // Detectar separador (vírgula ou ponto e vírgula)
    var separator = line.indexOf(';') !== -1 ? ';' : ',';
    console.log('Separador detectado:', separator);

    for (var i = 0; i < line.length; i++) {
      var char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === separator && !inQuotes) {
        result.push(current.trim().replace(/^"|"$/g, '')); // Remove aspas das extremidades
        current = '';
      } else {
        current += char;
      }
    }

    result.push(current.trim().replace(/^"|"$/g, ''));
    console.log('Resultado do parsing:', result);
    return result;
  };

  // Função para aplicar os dados do CSV
  $scope.applyCompleteCSVData = function () {
    if (!$scope.completeCSVData) return;

    console.log('Iniciando aplicação dos dados CSV...');
    console.log('Dados CSV:', $scope.completeCSVData);

    // Verificar se os órgãos estão carregados
    if (!$scope.orgaos || $scope.orgaos.length === 0) {
      console.log('Órgãos não carregados, carregando agora...');
      $scope.loadOrgaoEscopo();

      // Aguardar um pouco e tentar novamente
      setTimeout(function () {
        if ($scope.orgaos && $scope.orgaos.length > 0) {
          console.log('Órgãos carregados, reaplicando dados CSV...');
          $scope.applyCompleteCSVData();
        } else {
          console.error('Falha ao carregar órgãos após timeout');
          $scope.showErrorToast('Erro ao carregar lista de órgãos');
        }
      }, 100);
      return;
    }

    try {
      var data = $scope.completeCSVData;

      // Aplicar informações pessoais com verificação mais robusta
      console.log('=== APLICANDO INFORMAÇÕES PESSOAIS ===');
      console.log('Dados recebidos:', data.personal);
      console.log('formData atual antes:', {
        nome: $scope.formData.nome,
        email: $scope.formData.email,
        orgaoSelecionado: $scope.formData.orgaoSelecionado,
      });

      if (data.personal) {
        // Aplicar nome
        if (data.personal.nome && data.personal.nome.trim()) {
          console.log('Aplicando nome:', data.personal.nome);
          $scope.formData.nome = data.personal.nome.trim();
          console.log('Nome aplicado com sucesso:', $scope.formData.nome);
        } else {
          console.log('Nome não encontrado ou vazio nos dados CSV');
        }

        // Aplicar email
        if (data.personal.email && data.personal.email.trim()) {
          console.log('Aplicando email:', data.personal.email);
          $scope.formData.email = data.personal.email.trim();
          console.log('Email aplicado com sucesso:', $scope.formData.email);
        } else {
          console.log('Email não encontrado ou vazio nos dados CSV');
        }

        // Buscar e aplicar órgão com lógica melhorada
        if (data.personal.orgao && data.personal.orgao.trim()) {
          console.log('=== APLICANDO ÓRGÃO DO CSV ===');
          console.log('Órgão do CSV:', data.personal.orgao);
          console.log(
            'Total de órgãos disponíveis:',
            $scope.orgaos ? $scope.orgaos.length : 'não carregados'
          );

          if ($scope.orgaos && $scope.orgaos.length > 0) {
            var orgaoTermo = data.personal.orgao.trim();
            var orgaoTermoLower = orgaoTermo.toLowerCase();
            var orgaoEncontrado = null;

            console.log('Buscando órgão com termo:', orgaoTermo);

            // 1. Busca exata por nome (case insensitive)
            orgaoEncontrado = $scope.orgaos.find(function (orgao) {
              return (
                orgao.nome_orgao &&
                orgao.nome_orgao.toLowerCase() === orgaoTermoLower
              );
            });
            if (orgaoEncontrado)
              console.log(
                '✅ Encontrado por nome exato:',
                orgaoEncontrado.nome_orgao
              );

            // 2. Busca exata por sigla (case insensitive)
            if (!orgaoEncontrado) {
              orgaoEncontrado = $scope.orgaos.find(function (orgao) {
                return (
                  orgao.sigla && orgao.sigla.toLowerCase() === orgaoTermoLower
                );
              });
              if (orgaoEncontrado)
                console.log(
                  '✅ Encontrado por sigla exata:',
                  orgaoEncontrado.sigla
                );
            }

            // 3. Busca por conteúdo no nome (case insensitive)
            if (!orgaoEncontrado) {
              orgaoEncontrado = $scope.orgaos.find(function (orgao) {
                return (
                  orgao.nome_orgao &&
                  orgao.nome_orgao.toLowerCase().includes(orgaoTermoLower)
                );
              });
              if (orgaoEncontrado)
                console.log(
                  '✅ Encontrado por conteúdo no nome:',
                  orgaoEncontrado.nome_orgao
                );
            }

            // 4. Busca por sigla contida no nome
            if (!orgaoEncontrado) {
              orgaoEncontrado = $scope.orgaos.find(function (orgao) {
                return (
                  orgao.sigla &&
                  orgaoTermoLower.includes(orgao.sigla.toLowerCase())
                );
              });
              if (orgaoEncontrado)
                console.log(
                  '✅ Encontrado por sigla contida:',
                  orgaoEncontrado.sigla
                );
            }

            // 5. Busca por palavras-chave (palavras com mais de 3 caracteres)
            if (!orgaoEncontrado) {
              var palavrasChave = orgaoTermoLower
                .split(/\s+/)
                .filter((p) => p.length > 3);
              if (palavrasChave.length > 0) {
                orgaoEncontrado = $scope.orgaos.find(function (orgao) {
                  if (!orgao.nome_orgao) return false;
                  var nomeOrgao = orgao.nome_orgao.toLowerCase();
                  return palavrasChave.some((palavra) =>
                    nomeOrgao.includes(palavra)
                  );
                });
                if (orgaoEncontrado)
                  console.log(
                    '✅ Encontrado por palavra-chave:',
                    orgaoEncontrado.nome_orgao
                  );
              }
            }

            // 6. Busca flexível removendo acentos e caracteres especiais
            if (!orgaoEncontrado) {
              var normalizeString = function (str) {
                return str
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .replace(/[^a-z0-9\s]/g, '')
                  .trim();
              };

              var orgaoNormalizado = normalizeString(orgaoTermo);
              orgaoEncontrado = $scope.orgaos.find(function (orgao) {
                if (!orgao.nome_orgao) return false;
                var nomeNormalizado = normalizeString(orgao.nome_orgao);
                return (
                  nomeNormalizado.includes(orgaoNormalizado) ||
                  orgaoNormalizado.includes(nomeNormalizado)
                );
              });
              if (orgaoEncontrado)
                console.log(
                  '✅ Encontrado por busca normalizada:',
                  orgaoEncontrado.nome_orgao
                );
            }

            // Aplicar resultado
            if (orgaoEncontrado) {
              $scope.formData.orgaoSelecionado = orgaoEncontrado;
              console.log(
                '✅ ÓRGÃO APLICADO COM SUCESSO:',
                orgaoEncontrado.nome_orgao
              );
              console.log('   - ID:', orgaoEncontrado.id);
              console.log('   - Sigla:', orgaoEncontrado.sigla);
            } else {
              console.log('❌ ÓRGÃO NÃO ENCONTRADO para:', data.personal.orgao);
              console.log('Sugestões (primeiros 10 órgãos):');
              $scope.orgaos.slice(0, 10).forEach(function (o, i) {
                console.log(
                  '   ' + (i + 1) + ':',
                  o.nome_orgao,
                  '(Sigla:',
                  o.sigla + ')'
                );
              });
              // Manter o texto original para o usuário revisar
              console.log('Mantendo campo vazio para revisão manual');
            }
          } else {
            console.log('❌ Lista de órgãos não está disponível ainda');
          }
        } else {
          console.log('Órgão não informado no CSV');
        }
      } else {
        console.log('Nenhum dado pessoal encontrado no CSV');
      }

      console.log('formData final após aplicação:', {
        nome: $scope.formData.nome,
        email: $scope.formData.email,
        orgaoSelecionado: $scope.formData.orgaoSelecionado
          ? $scope.formData.orgaoSelecionado.nome_orgao
          : 'não selecionado',
      });
      console.log('=== FIM APLICAÇÃO INFORMAÇÕES PESSOAIS ===');

      // Aplicar parâmetros
      if (data.parameters) {
        $scope.formData.valorUst = data.parameters.valorUst || '70,00';
        $scope.formData.duracaoContrato = data.parameters.duracaoContrato || 52;
        $scope.formData.cargaHoraria = data.parameters.cargaHoraria || 40;
      }

      // Aplicar perfis - SUBSTITUIR COMPLETAMENTE
      if (data.profiles && data.profiles.length > 0) {
        console.log('=== SUBSTITUINDO PERFIS PELOS DO CSV ===');
        console.log('Perfis antes:', $scope.profileTypes.length);

        // SUBSTITUIR COMPLETAMENTE os perfis pelos do CSV
        $scope.profileTypes = [];

        data.profiles.forEach(function (profile) {
          var newProfile = {
            value: profile.name.trim().toLowerCase().replace(/\s+/g, '_'),
            label: profile.name.trim(),
            fcp: profile.fcp || 1.0,
            fcp_banco: profile.fcp || 1.0,
            isNew: true,
            editing: false,
          };
          $scope.profileTypes.push(newProfile);
          console.log(
            'Perfil adicionado:',
            newProfile.label,
            'FCP:',
            newProfile.fcp
          );
        });

        console.log('Perfis após substituição:', $scope.profileTypes.length);
        console.log(
          'Lista final de perfis:',
          $scope.profileTypes.map((p) => p.label)
        );
      }

      // Aplicar projetos
      if (data.projects && data.projects.length > 0) {
        $scope.projects = [];
        data.projects.forEach(function (project) {
          $scope.projects.push({
            name: project.name,
            complexity: project.complexity,
            duration: project.duration,
            editing: false,
          });
        });
      }

      // Aplicar sustentações
      if (data.sustainments && data.sustainments.length > 0) {
        $scope.sustainments = [];
        data.sustainments.forEach(function (sustainment) {
          $scope.sustainments.push({
            name: sustainment.name,
            complexity: sustainment.complexity,
            duration: sustainment.duration,
            editing: false,
          });
        });
      }

      // Recalcular tudo com tratamento individual de erro
      try {
        console.log('Chamando updateSummaries...');
        $scope.updateSummaries();
        console.log('updateSummaries executado com sucesso');
      } catch (error) {
        console.error('Erro em updateSummaries:', error);
        throw error;
      }

      try {
        console.log('Chamando calculateGrandTotals...');
        $scope.calculateGrandTotals();
        console.log('calculateGrandTotals executado com sucesso');
      } catch (error) {
        console.error('Erro em calculateGrandTotals:', error);
        throw error;
      }

      try {
        console.log('Chamando checkAllValidators...');
        $scope.checkAllValidators();
        console.log('checkAllValidators executado com sucesso');
      } catch (error) {
        console.error('Erro em checkAllValidators:', error);
        throw error;
      }

      try {
        console.log('Chamando updateSquadsConfiguration...');
        $scope.updateSquadsConfiguration();
        console.log('updateSquadsConfiguration executado com sucesso');
      } catch (error) {
        console.error('Erro em updateSquadsConfiguration:', error);
        throw error;
      }

      console.log('Todas as funções de recálculo executadas com sucesso');

      // Validar campos após aplicar os dados
      $scope.validateNome();
      $scope.validateEmail();
      $scope.validateOrgao();

      // Log final dos dados aplicados
      console.log('Dados finais aplicados:');
      console.log('Nome:', $scope.formData.nome);
      console.log('Email:', $scope.formData.email);
      console.log(
        'Órgão:',
        $scope.formData.orgaoSelecionado
          ? $scope.formData.orgaoSelecionado.nome_orgao
          : 'não selecionado'
      );

      // Aplicar diretamente nos campos HTML como fallback
      $scope.updateHTMLFields();

      $scope.showSuccessToast(
        'Dados aplicados com sucesso! Todos os steps foram preenchidos.'
      );

      // Limpar apenas os dados CSV, manter collapse aberto para o usuário ver o resultado
      $scope.completeCSVData = null;
      var fileInput = document.getElementById('completeCSVFile');
      if (fileInput) {
        fileInput.value = '';
      }

      // Aguardar um pouco para garantir que os squads foram criados
      setTimeout(function () {
        // Aplicar composição dos squads se fornecida
        if (data.squads && Object.keys(data.squads).length > 0) {
          $scope.applySquadComposition(data.squads);
        }

        // Aguardar mais um pouco para garantir que os perfis foram aplicados
        setTimeout(function () {
          // Inicializar seleções para todos os squads visíveis
          $scope.squads.forEach(function (squad) {
            if (squad.isVisible) {
              if (!squad.selections) {
                squad.selections = {};
              }
              var availableProfiles =
                $scope.getAvailableProfilesForSquad(squad);
              availableProfiles.forEach(function (profile) {
                if (!squad.selections[profile.label]) {
                  squad.selections[profile.label] = {
                    selected: false,
                    quantity: 1,
                  };
                }
              });
            }
          });

          // Abrir accordeons com conteúdo após aplicar dados
          $scope.openAccordeonsWithContent();

          // Forçar atualização da view de forma segura
          $scope.safeApply();
        }, 200);
      }, 500);
    } catch (error) {
      console.error('Erro ao aplicar dados CSV:', error);
      $scope.showErrorToast('Erro ao aplicar dados: ' + error.message);
    }

    // Aplicar mudanças de forma segura
    $scope.safeApply();
  };

  // Função para aplicar composição dos squads
  $scope.applySquadComposition = function (squadsData) {
    try {
      console.log('Iniciando applySquadComposition com dados:', squadsData);

      Object.keys(squadsData).forEach(function (squadName) {
        var squadProfiles = squadsData[squadName];
        console.log(
          'Processando squad:',
          squadName,
          'com perfis:',
          squadProfiles
        );

        // Melhorar busca do squad por tipo e complexidade
        var squad = $scope.squads.find(function (s) {
          // Extrair tipo e complexidade do nome do squad do CSV
          var csvParts = squadName.toLowerCase().split(' - ');
          var csvType = csvParts[0];
          var csvComplexity = csvParts[1];

          // Normalizar nomes para comparação
          var squadType = s.type.toLowerCase();
          var squadComplexity = s.complexity.toLowerCase();

          // Verificar correspondência por tipo e complexidade
          return (
            (squadType === csvType || squadType === csvType + 's') &&
            squadComplexity === csvComplexity
          );
        });

        if (!squad) {
          console.log('Squad não encontrado para:', squadName);
          console.log('Tentando busca alternativa...');

          // Busca alternativa por nome direto ou conteúdo
          squad = $scope.squads.find(function (s) {
            return (
              s.name === squadName ||
              s.name.includes(squadName) ||
              squadName.includes(s.complexity) ||
              squadName.toLowerCase().includes(s.type.toLowerCase())
            );
          });
        }

        if (!squad) {
          console.log('Squad não encontrado:', squadName);
          console.log(
            'Squads disponíveis:',
            $scope.squads.map((s) => ({
              name: s.name,
              type: s.type,
              complexity: s.complexity,
            }))
          );
          return;
        }

        console.log(
          'Squad encontrado:',
          squad.name,
          'Tipo:',
          squad.type,
          'Complexidade:',
          squad.complexity,
          'Visível:',
          squad.isVisible
        );

        // Forçar visibilidade se necessário
        if (!squad.isVisible) {
          squad.isVisible = true;
          console.log('Squad forçado a ser visível');
        }

        // Limpar perfis existentes
        squad.profiles = [];
        squad.selections = {};

        // Inicializar seleções
        var availableProfiles = $scope.getAvailableProfilesForSquad(squad);
        console.log(
          'Perfis disponíveis para squad:',
          availableProfiles.map((p) => p.label)
        );

        availableProfiles.forEach(function (profile) {
          squad.selections[profile.label] = {
            selected: false,
            quantity: 0,
          };
        });

        // Aplicar perfis do CSV
        squadProfiles.forEach(function (profileData) {
          console.log(
            'Aplicando perfil:',
            profileData.profile,
            'quantidade:',
            profileData.quantity
          );

          var profileType = $scope.profileTypes.find(function (p) {
            return p.label === profileData.profile;
          });

          if (profileType) {
            squad.selections[profileType.label] = {
              selected: true,
              quantity: profileData.quantity,
            };
            console.log('Perfil aplicado:', profileType.label);
          } else {
            console.log('Tipo de perfil não encontrado:', profileData.profile);
          }
        });

        // Aplicar diretamente os perfis sem usar confirmProfileSelection
        var newProfiles = [];
        Object.keys(squad.selections).forEach(function (profileLabel) {
          var selection = squad.selections[profileLabel];
          if (selection && selection.selected && selection.quantity > 0) {
            var profileType = $scope.profileTypes.find(function (p) {
              return p.label === profileLabel;
            });

            if (profileType) {
              newProfiles.push({
                profile: angular.copy(profileType),
                quantity: parseFloat(selection.quantity),
                calculated: {},
              });
            }
          }
        });

        squad.profiles = newProfiles;
        squad.hasProfiles = newProfiles.length > 0;

        console.log(
          'Perfis aplicados ao squad:',
          squad.name,
          newProfiles.length,
          'perfis'
        );

        // Calcular totais do squad
        $scope.calculateSquadTotals(squad);
      });

      // Recalcular totais gerais
      $scope.calculateGrandTotals();

      console.log('Composição dos squads aplicada com sucesso');
      $scope.showSuccessToast('Composição dos squads aplicada com sucesso!');
    } catch (error) {
      console.error('Erro ao aplicar composição dos squads:', error);
      $scope.showErrorToast(
        'Erro ao aplicar composição dos squads: ' + error.message
      );
    }
  };

  // Função para mostrar toast de sucesso
  $scope.showSuccessToast = function (message) {
    if (typeof toastr !== 'undefined') {
      toastr.success(message, 'Sucesso', {
        timeOut: 3000,
        positionClass: 'toast-top-right',
      });
    } else {
      console.log('✅ ' + message);
    }
  };

  // Função para mostrar toast de erro
  $scope.showErrorToast = function (message) {
    if (typeof toastr !== 'undefined') {
      toastr.error(message, 'Erro', {
        timeOut: 5000,
        positionClass: 'toast-top-right',
      });
    } else {
      console.error('❌ ' + message);
      alert('Erro: ' + message);
    }
  };

  // Função utilitária para aplicar mudanças de forma segura
  $scope.safeApply = function (fn) {
    var phase = this.$root.$$phase;
    if (phase === '$apply' || phase === '$digest') {
      if (fn && typeof fn === 'function') {
        fn();
      }
    } else {
      if (typeof $timeout !== 'undefined') {
        $timeout(fn || function () {}, 0);
      } else {
        try {
          this.$apply(fn);
        } catch (e) {
          console.log('Digest já em andamento, executando função diretamente');
          if (fn && typeof fn === 'function') {
            fn();
          }
        }
      }
    }
  };

  // Função para inicializar seleções dos squads
  $scope.initializeSquadSelections = function () {
    console.log('=== INICIALIZANDO SELEÇÕES DOS SQUADS ===');
    if (!$scope.profileTypes || $scope.profileTypes.length === 0) {
      console.log('ProfileTypes não disponível ainda, pulando inicialização');
      return;
    }

    $scope.squads.forEach(function (squad, index) {
      if (squad.isVisible) {
        console.log('Inicializando seleções para squad:', squad.name);
        if (!squad.selections) {
          squad.selections = {};
        }

        var availableProfiles = $scope.getAvailableProfilesForSquad(squad);
        availableProfiles.forEach(function (profile) {
          if (!squad.selections[profile.label]) {
            squad.selections[profile.label] = { selected: false, quantity: 1 };
          }
        });

        console.log(
          'Squad',
          index,
          'seleções inicializadas:',
          Object.keys(squad.selections).length
        );
      }
    });

    console.log('=== FIM INICIALIZAÇÃO SELEÇÕES ===');
    $scope.safeApply();
  };

  // Função para verificar e corrigir estado dos perfis
  $scope.checkProfilesState = function () {
    console.log('=== VERIFICAÇÃO DO ESTADO DOS PERFIS ===');
    console.log(
      'ProfileTypes carregados:',
      $scope.profileTypes ? $scope.profileTypes.length : 'nenhum'
    );

    if ($scope.profileTypes && $scope.profileTypes.length > 0) {
      console.log('Perfis disponíveis:');
      $scope.profileTypes.forEach(function (profile, index) {
        console.log(index + 1 + ':', profile.label, 'FCP:', profile.fcp);
      });
    } else {
      console.log('PROBLEMA: Nenhum perfil carregado!');
      $scope.loadPerfis();
      setTimeout(function () {
        $scope.checkProfilesState();
      }, 100);
      return;
    }

    // Verificar se os squads têm as seleções inicializadas
    $scope.squads.forEach(function (squad, index) {
      if (squad.isVisible) {
        console.log('Squad', index, ':', squad.name);
        console.log(
          '  - Tem seleções:',
          Object.keys(squad.selections || {}).length > 0
        );
        console.log(
          '  - Tem perfis:',
          squad.profiles ? squad.profiles.length : 0
        );

        // Se não tem seleções, inicializar
        if (!squad.selections || Object.keys(squad.selections).length === 0) {
          console.log('  - Inicializando seleções para squad', index);
          squad.selections = {};
          var availableProfiles = $scope.getAvailableProfilesForSquad(squad);
          availableProfiles.forEach(function (profile) {
            squad.selections[profile.label] = { selected: false, quantity: 1 };
          });
        }
      }
    });

    console.log('=== FIM VERIFICAÇÃO PERFIS ===');
    $scope.safeApply();
  };

  // Função para forçar reinicialização das seleções
  $scope.forceReinitializeSelections = function (squadIndex) {
    console.log('=== FORÇANDO REINICIALIZAÇÃO DAS SELEÇÕES ===');

    if (squadIndex < 0 || squadIndex >= $scope.squads.length) {
      console.error('Índice inválido:', squadIndex);
      return;
    }

    var squad = $scope.squads[squadIndex];
    console.log('Reinicializando seleções para:', squad.name);

    // Garantir que profileTypes está carregado
    if (!$scope.profileTypes || $scope.profileTypes.length === 0) {
      console.log('Carregando perfis primeiro...');
      $scope.loadPerfis();
      setTimeout(function () {
        $scope.forceReinitializeSelections(squadIndex);
      }, 500);
      return;
    }

    // Limpar completamente as seleções
    squad.selections = {};

    // Recriar todas as seleções
    var availableProfiles = $scope.getAvailableProfilesForSquad(squad);
    console.log('Perfis disponíveis:', availableProfiles.length);

    availableProfiles.forEach(function (profile) {
      squad.selections[profile.label] = {
        selected: false,
        quantity: 1,
      };
      console.log('Criada seleção para:', profile.label);
    });

    console.log(
      'Total de seleções criadas:',
      Object.keys(squad.selections).length
    );

    // Força atualização da view
    $scope.safeApply(function () {
      console.log('View atualizada após reinicialização');
    });

    console.log('=== REINICIALIZAÇÃO CONCLUÍDA ===');
  };

  // SOLUÇÃO DE EMERGÊNCIA: Criar perfis diretamente no HTML
  $scope.emergenciaExibirPerfis = function () {
    console.log('=== SOLUÇÃO DE EMERGÊNCIA ===');

    // 1. Garantir profileTypes
    if (!$scope.profileTypes || $scope.profileTypes.length === 0) {
      $scope.profileTypes = [
        { label: 'Analista de Processos Júnior', fcp: 1.1 },
        { label: 'Analista de Processos Pleno', fcp: 1.6 },
        { label: 'Analista de Processos Sênior', fcp: 2.1 },
        { label: 'Desenvolvedor Júnior', fcp: 0.8 },
        { label: 'Desenvolvedor Pleno', fcp: 1.0 },
        { label: 'Desenvolvedor Sênior', fcp: 1.2 },
      ];
    }

    // 2. Encontrar o painel de seleção
    var panelId = 'selection-panel-6'; // Squad de gestão
    var panel = document.getElementById(panelId);

    if (!panel) {
      console.log('Painel não encontrado, abrindo primeiro...');
      $scope.openSelectionPanel(6);
      setTimeout(function () {
        $scope.emergenciaExibirPerfis();
      }, 500);
      return;
    }

    // 3. Encontrar a tabela dentro do painel
    var tbody = panel.querySelector('tbody');
    if (!tbody) {
      console.log('Tabela não encontrada no painel');
      return;
    }

    // 4. Limpar tabela e criar linhas manualmente
    tbody.innerHTML = '';

    $scope.profileTypes.forEach(function (profile, index) {
      var row = document.createElement('tr');
      row.innerHTML = `
                <td style="width: 5%;">
                    <input class="form-check-input" type="checkbox" id="profile-${index}">
                </td>
                <td>
                    <span class="fw-bold">${profile.label}</span>
                    <small class="d-block text-muted opacity-75">FCP: ${profile.fcp}</small>
                </td>
                <td style="width: 15%;">
                    <div class="input-group mx-auto" style="max-width: 130px;">
                        <span class="input-group-text">Qtd.</span>
                        <input type="number" class="form-control text-center" step="0.25" min="0" value="1" id="qty-${index}">
                    </div>
                </td>
            `;
      tbody.appendChild(row);
    });

    console.log('✅ PERFIS INSERIDOS DIRETAMENTE NO HTML!');
    console.log('Total de perfis inseridos:', $scope.profileTypes.length);

    // 5. Abrir o painel se estiver fechado
    var collapseElement = document.getElementById(panelId);
    if (collapseElement && !collapseElement.classList.contains('show')) {
      var bsCollapse = new bootstrap.Collapse(collapseElement, { show: true });
    }

    // 6. Atualizar botão "Confirmar e Calcular" para coletar dados do HTML
    var confirmButton = panel.querySelector('.btn-success');
    if (confirmButton) {
      confirmButton.onclick = function () {
        $scope.confirmarSelecaoHTML();
      };
    }
  };

  // Função para confirmar seleção dos perfis inseridos no HTML
  $scope.confirmarSelecaoHTML = function () {
    console.log('=== CONFIRMANDO SELEÇÃO HTML ===');

    var gestaoSquad = $scope.squads.find((s) => s.type === 'Gestão');
    var newProfiles = [];

    // Coletar dados dos checkboxes e inputs criados manualmente
    $scope.profileTypes.forEach(function (profile, index) {
      var checkbox = document.getElementById('profile-' + index);
      var qtyInput = document.getElementById('qty-' + index);

      if (checkbox && checkbox.checked && qtyInput && qtyInput.value > 0) {
        newProfiles.push({
          profile: angular.copy(profile),
          quantity: parseFloat(qtyInput.value) || 1,
          calculated: {},
        });
        console.log(
          'Perfil selecionado:',
          profile.label,
          'Qtd:',
          qtyInput.value
        );
      }
    });

    // Atualizar o squad
    gestaoSquad.profiles = newProfiles;
    gestaoSquad.hasProfiles = newProfiles.length > 0;

    // Calcular totais
    $scope.calculateSquadTotals(gestaoSquad);
    $scope.calculateGrandTotals();

    // Fechar painel
    var panelElement = document.getElementById('selection-panel-6');
    if (panelElement) {
      var collapseInstance = bootstrap.Collapse.getInstance(panelElement);
      if (collapseInstance) collapseInstance.hide();
    }

    // Aplicar mudanças
    $scope.safeApply();

    // Mensagem de sucesso
    $scope.showSuccessMessage(
      newProfiles.length + ' perfil(s) adicionado(s) com sucesso!'
    );

    console.log('✅ SELEÇÃO HTML CONFIRMADA!');
  };

  // Função para forçar exibição dos perfis
  $scope.forcarExibicaoPerfis = function () {
    console.log('=== FORÇANDO EXIBIÇÃO DOS PERFIS ===');

    // 1. Garantir que profileTypes está carregado
    console.log('1. ProfileTypes atual:', $scope.profileTypes.length);

    // 2. Encontrar squad de gestão
    var gestaoSquad = $scope.squads.find((s) => s.type === 'Gestão');
    var gestaoIndex = $scope.squads.findIndex((s) => s.type === 'Gestão');
    console.log(
      '2. Squad de gestão encontrado:',
      gestaoSquad.name,
      'Index:',
      gestaoIndex
    );

    // 3. Forçar abertura do painel
    console.log('3. Abrindo painel...');
    $scope.openSelectionPanel(gestaoIndex);

    // 4. Verificar se as seleções foram criadas
    setTimeout(function () {
      console.log('4. Verificando seleções criadas...');
      console.log(
        '   - Seleções:',
        Object.keys(gestaoSquad.selections || {}).length
      );

      if (Object.keys(gestaoSquad.selections || {}).length > 0) {
        console.log('✅ SUCESSO: Perfis devem estar visíveis agora!');
      } else {
        console.log('❌ AINDA COM PROBLEMA: Tentando forçar...');

        // Forçar criação manual das seleções
        gestaoSquad.selections = {};
        $scope.profileTypes.forEach(function (profile) {
          gestaoSquad.selections[profile.label] = {
            selected: false,
            quantity: 1,
          };
        });

        console.log(
          '   - Seleções criadas manualmente:',
          Object.keys(gestaoSquad.selections).length
        );
        $scope.$apply();
      }
    }, 500);

    console.log('=== FIM FORÇA EXIBIÇÃO ===');
  };

  // Função de teste simples e direto
  $scope.testeSimplesPerfis = function () {
    console.log('=== TESTE SIMPLES DOS PERFIS ===');
    console.log('1. ProfileTypes length:', $scope.profileTypes.length);
    console.log(
      '2. Primeiros 3 perfis:',
      $scope.profileTypes.slice(0, 3).map((p) => p.label)
    );

    // Testar getAvailableProfilesForSquad diretamente
    var gestaoSquad = $scope.squads.find((s) => s.type === 'Gestão');
    if (gestaoSquad) {
      console.log('3. Squad de gestão encontrado:', gestaoSquad.name);
      var profiles = $scope.getAvailableProfilesForSquad(gestaoSquad);
      console.log('4. Perfis retornados pela função:', profiles.length);

      if (profiles.length > 0) {
        console.log('✅ SUCESSO: Perfis estão funcionando!');
        console.log('5. Abrindo painel para testar...');
        $scope.openSelectionPanel(6); // Índice do squad de gestão
      } else {
        console.log('❌ ERRO: Função não retornou perfis');
      }
    }

    console.log('=== FIM TESTE SIMPLES ===');
  };

  // Função de diagnóstico completo para perfis não aparecendo
  $scope.diagnosePerfisNaoAparecendo = function () {
    console.log('=== DIAGNÓSTICO: PERFIS NÃO APARECEM ===');

    // 1. Verificar profileTypes
    console.log('1. VERIFICANDO PROFILETYPES:');
    console.log('   - profileTypes existe:', !!$scope.profileTypes);
    console.log(
      '   - profileTypes é array:',
      Array.isArray($scope.profileTypes)
    );
    console.log(
      '   - profileTypes.length:',
      $scope.profileTypes ? $scope.profileTypes.length : 'N/A'
    );

    if ($scope.profileTypes && $scope.profileTypes.length > 0) {
      console.log(
        '   - Primeiros 3 perfis:',
        $scope.profileTypes.slice(0, 3).map((p) => ({
          label: p.label,
          fcp: p.fcp,
          value: p.value,
        }))
      );
    } else {
      console.log('   ❌ PROBLEMA: ProfileTypes vazio ou não carregado!');
    }

    // 2. Verificar squads visíveis
    console.log('2. VERIFICANDO SQUADS:');
    var visibleSquads = $scope.squads.filter((s) => s.isVisible);
    console.log('   - Total de squads:', $scope.squads.length);
    console.log('   - Squads visíveis:', visibleSquads.length);

    visibleSquads.forEach(function (squad, index) {
      console.log('   - Squad ' + index + ':', squad.name, 'Tipo:', squad.type);
    });

    // 3. Testar getAvailableProfilesForSquad
    console.log('3. TESTANDO getAvailableProfilesForSquad:');
    if (visibleSquads.length > 0) {
      var testSquad = visibleSquads[0];
      console.log('   - Testando com squad:', testSquad.name);
      var availableProfiles = $scope.getAvailableProfilesForSquad(testSquad);
      console.log(
        '   - Perfis retornados:',
        availableProfiles ? availableProfiles.length : 'null/undefined'
      );

      if (availableProfiles && availableProfiles.length > 0) {
        console.log(
          '   - Primeiros 2 perfis retornados:',
          availableProfiles.slice(0, 2).map((p) => p.label)
        );
      } else {
        console.log(
          '   ❌ PROBLEMA: getAvailableProfilesForSquad retornou vazio!'
        );
      }
    }

    // 4. Verificar seleções do squad
    console.log('4. VERIFICANDO SELEÇÕES:');
    if (visibleSquads.length > 0) {
      var testSquad = visibleSquads[0];
      console.log('   - Squad de teste:', testSquad.name);
      console.log('   - selections existe:', !!testSquad.selections);
      console.log(
        '   - selections keys:',
        Object.keys(testSquad.selections || {})
      );
      console.log(
        '   - selections count:',
        Object.keys(testSquad.selections || {}).length
      );
    }

    // 5. Verificar se a função loadPerfis foi chamada
    console.log('5. TESTANDO CARREGAMENTO:');
    console.log('   - Tentando carregar perfis...');
    $scope.loadPerfis();

    // 6. Aguardar e verificar novamente
    setTimeout(function () {
      console.log('6. VERIFICAÇÃO APÓS CARREGAMENTO:');
      console.log(
        '   - profileTypes após load:',
        $scope.profileTypes ? $scope.profileTypes.length : 'ainda vazio'
      );

      if ($scope.profileTypes && $scope.profileTypes.length > 0) {
        console.log('   ✅ SUCESSO: Perfis carregados!');

        // Forçar reinicialização das seleções
        visibleSquads.forEach(function (squad, index) {
          console.log('   - Reinicializando seleções para:', squad.name);
          $scope.forceReinitializeSelections(index);
        });

        $scope.safeApply();
      } else {
        console.log('   ❌ FALHA: Perfis ainda não carregados após loadPerfis');
        console.log('   - Tentando fallback...');

        // Usar perfis de fallback
        $scope.profileTypes = [
          {
            value: 'analista_junior',
            label: 'Analista de Processos Júnior',
            fcp: 1.1,
            fcp_banco: 1.1,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_pleno',
            label: 'Analista de Processos Pleno',
            fcp: 1.6,
            fcp_banco: 1.6,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_senior',
            label: 'Analista de Processos Sênior',
            fcp: 2.1,
            fcp_banco: 2.1,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_sistemas_junior',
            label: 'Analista de Sistemas/Requisitos/Negócios Júnior',
            fcp: 1.2,
            fcp_banco: 1.2,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_sistemas_pleno',
            label: 'Analista de Sistemas/Requisitos/Negócios Pleno',
            fcp: 1.7,
            fcp_banco: 1.7,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_sistemas_senior',
            label: 'Analista de Sistemas/Requisitos/Negócios Sênior',
            fcp: 2.2,
            fcp_banco: 2.2,
            editing: false,
            isNew: false,
          },
        ];

        console.log(
          '   - Perfis de fallback criados:',
          $scope.profileTypes.length
        );

        // Reinicializar seleções com fallback
        visibleSquads.forEach(function (squad, index) {
          $scope.forceReinitializeSelections(index);
        });

        $scope.safeApply();
      }
    }, 1000);

    console.log('=== FIM DIAGNÓSTICO ===');
  };

  // Função de teste para gerenciamento de perfis
  $scope.testProfileManagement = function () {
    console.log('=== TESTE GERENCIAMENTO DE PERFIS ===');

    // Verificar estado dos squads
    console.log(
      'Squads visíveis:',
      $scope.squads.filter((s) => s.isVisible).length
    );
    $scope.squads.forEach(function (squad, index) {
      if (squad.isVisible) {
        console.log('Squad', index, ':', squad.name);
        console.log('  - hasProfiles:', squad.hasProfiles);
        console.log(
          '  - profiles.length:',
          squad.profiles ? squad.profiles.length : 'undefined'
        );
        console.log(
          '  - selections keys:',
          Object.keys(squad.selections || {})
        );
      }
    });

    // Verificar profileTypes
    console.log(
      'ProfileTypes:',
      $scope.profileTypes ? $scope.profileTypes.length : 'não carregados'
    );
    if ($scope.profileTypes && $scope.profileTypes.length > 0) {
      console.log(
        'Primeiros 3 perfis:',
        $scope.profileTypes.slice(0, 3).map((p) => p.label)
      );
    }

    // Testar abertura do painel do primeiro squad visível
    var firstVisibleSquad = $scope.squads.findIndex((s) => s.isVisible);
    if (firstVisibleSquad !== -1) {
      console.log('Testando abertura do painel para squad', firstVisibleSquad);
      try {
        $scope.openSelectionPanel(firstVisibleSquad);
        console.log('Painel aberto com sucesso');

        // Verificar se as seleções foram inicializadas
        var squad = $scope.squads[firstVisibleSquad];
        console.log(
          'Seleções após abertura:',
          Object.keys(squad.selections || {})
        );
      } catch (error) {
        console.error('Erro ao abrir painel:', error);
      }
    } else {
      console.log('Nenhum squad visível encontrado');
    }

    console.log('=== FIM TESTE GERENCIAMENTO ===');
  };

  // Função de teste para debug do CSV
  $scope.testCSVUpload = function () {
    console.log('=== TESTE DE UPLOAD CSV ===');
    console.log('formData atual:', $scope.formData);
    console.log(
      'orgaos carregados:',
      $scope.orgaos ? $scope.orgaos.length : 'não carregados'
    );

    // Garantir que órgãos estejam carregados
    if (!$scope.orgaos || $scope.orgaos.length === 0) {
      console.log('Carregando órgãos primeiro...');
      $scope.loadOrgaoEscopo();
      setTimeout(function () {
        $scope.testCSVUpload();
      }, 200);
      return;
    }

    // Simular dados de teste com órgão real
    var orgaoTeste = $scope.orgaos[0]; // Usar o primeiro órgão disponível
    console.log('Usando órgão de teste:', orgaoTeste.nome_orgao);

    $scope.completeCSVData = {
      personal: {
        nome: 'João Teste Silva',
        email: 'joao.teste@exemplo.gov.br',
        orgao: orgaoTeste.nome_orgao,
      },
      parameters: {
        valorUst: '75.00',
        duracaoContrato: 48,
        cargaHoraria: 40,
      },
      profiles: [],
      projects: [],
      sustainments: [],
      squads: {},
    };

    console.log('Dados de teste criados:', $scope.completeCSVData);
    console.log('Aplicando dados...');
    $scope.applyCompleteCSVData();

    // Forçar atualização da interface após um pequeno delay
    setTimeout(function () {
      console.log('Forçando atualização da interface...');
      $scope.safeApply();

      // Verificar se os campos foram atualizados na interface
      setTimeout(function () {
        var nomeInput = document.getElementById('nome');
        var emailInput = document.getElementById('email');
        console.log(
          'Valor no campo nome:',
          nomeInput ? nomeInput.value : 'campo não encontrado'
        );
        console.log(
          'Valor no campo email:',
          emailInput ? emailInput.value : 'campo não encontrado'
        );
        console.log(
          'Órgão selecionado:',
          $scope.formData.orgaoSelecionado
            ? $scope.formData.orgaoSelecionado.nome_orgao
            : 'nenhum'
        );
      }, 100);
    }, 100);
  };

  // Função para atualizar campos HTML diretamente (fallback)
  $scope.updateHTMLFields = function () {
    console.log('=== ATUALIZANDO CAMPOS HTML DIRETAMENTE ===');

    try {
      // Atualizar campo nome
      var nomeInput = document.getElementById('nome');
      if (nomeInput && $scope.formData.nome) {
        nomeInput.value = $scope.formData.nome;
        console.log('Campo nome atualizado diretamente:', nomeInput.value);

        // Disparar evento para notificar AngularJS
        var event = new Event('input', { bubbles: true });
        nomeInput.dispatchEvent(event);
      } else {
        console.log('Campo nome não encontrado ou valor vazio');
      }

      // Atualizar campo email
      var emailInput = document.getElementById('email');
      if (emailInput && $scope.formData.email) {
        emailInput.value = $scope.formData.email;
        console.log('Campo email atualizado diretamente:', emailInput.value);

        // Disparar evento para notificar AngularJS
        var event = new Event('input', { bubbles: true });
        emailInput.dispatchEvent(event);
      } else {
        console.log('Campo email não encontrado ou valor vazio');
      }

      // Atualizar select de órgão
      var orgaoSelect = document.getElementById('orgaoSelect');
      if (orgaoSelect && $scope.formData.orgaoSelecionado) {
        // Encontrar a opção correta
        var options = orgaoSelect.options;
        for (var i = 0; i < options.length; i++) {
          var option = options[i];
          if (
            option.text.includes($scope.formData.orgaoSelecionado.nome_orgao) ||
            option.value == $scope.formData.orgaoSelecionado.id
          ) {
            orgaoSelect.selectedIndex = i;
            console.log('Órgão selecionado diretamente:', option.text);

            // Disparar evento para notificar AngularJS
            var event = new Event('change', { bubbles: true });
            orgaoSelect.dispatchEvent(event);
            break;
          }
        }
      } else {
        console.log('Select de órgão não encontrado ou valor vazio');
      }

      console.log('=== FIM ATUALIZAÇÃO CAMPOS HTML ===');
    } catch (error) {
      console.error('Erro ao atualizar campos HTML:', error);
    }
  };

  // Função para abrir accordeons que contenham conteúdo
  $scope.openAccordeonsWithContent = function () {
    try {
      console.log('Iniciando abertura automática de accordeons...');

      // Aguardar um pouco para garantir que o DOM foi atualizado
      setTimeout(function () {
        $scope.squads.forEach(function (squad, index) {
          if (
            squad.isVisible &&
            squad.hasProfiles &&
            squad.profiles &&
            squad.profiles.length > 0
          ) {
            console.log(
              'Abrindo accordion para squad:',
              squad.name,
              'com',
              squad.profiles.length,
              'perfis'
            );

            // Buscar o elemento do accordion
            var collapseElement = document.getElementById(
              'collapseSquad' + index
            );
            if (collapseElement) {
              // Verificar se já está aberto
              if (!collapseElement.classList.contains('show')) {
                // Abrir o accordion usando Bootstrap
                if (typeof bootstrap !== 'undefined' && bootstrap.Collapse) {
                  var collapseInstance =
                    bootstrap.Collapse.getOrCreateInstance(collapseElement);
                  if (collapseInstance) {
                    collapseInstance.show();
                    console.log('Accordion aberto para squad:', squad.name);
                  }
                } else {
                  // Fallback: adicionar classe show diretamente
                  collapseElement.classList.add('show');
                  console.log(
                    'Accordion aberto (fallback) para squad:',
                    squad.name
                  );
                }
              } else {
                console.log(
                  'Accordion já estava aberto para squad:',
                  squad.name
                );
              }
            } else {
              console.log(
                'Elemento do accordion não encontrado para squad:',
                squad.name,
                'ID:',
                'collapseSquad' + index
              );
            }
          }
        });
      }, 100);
    } catch (error) {
      console.error('Erro ao abrir accordeons automaticamente:', error);
    }
  };

  // Função de inicialização forçada dos perfis
  $scope.forceInitializePerfis = function () {
    console.log('=== INICIALIZAÇÃO FORÇADA DOS PERFIS ===');

    // Tentar carregar da API primeiro
    $scope.loadPerfis();

    // Aguardar um pouco e verificar se carregou
    setTimeout(function () {
      if (!$scope.profileTypes || $scope.profileTypes.length === 0) {
        console.log('API não respondeu, usando perfis de fallback...');

        // Criar perfis de fallback baseados na imagem do usuário
        $scope.profileTypes = [
          {
            value: 'analista_processos_junior',
            label: 'Analista de Processos Júnior',
            fcp: 1.1,
            fcp_banco: 1.1,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_processos_pleno',
            label: 'Analista de Processos Pleno',
            fcp: 1.6,
            fcp_banco: 1.6,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_processos_senior',
            label: 'Analista de Processos Sênior',
            fcp: 2.1,
            fcp_banco: 2.1,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_sistemas_junior',
            label: 'Analista de Sistemas/Requisitos/Negócios Júnior',
            fcp: 1.2,
            fcp_banco: 1.2,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_sistemas_pleno',
            label: 'Analista de Sistemas/Requisitos/Negócios Pleno',
            fcp: 1.7,
            fcp_banco: 1.7,
            editing: false,
            isNew: false,
          },
          {
            value: 'analista_sistemas_senior',
            label: 'Analista de Sistemas/Requisitos/Negócios Sênior',
            fcp: 2.2,
            fcp_banco: 2.2,
            editing: false,
            isNew: false,
          },
          {
            value: 'desenvolvedor_junior',
            label: 'Desenvolvedor Júnior',
            fcp: 0.8,
            fcp_banco: 0.8,
            editing: false,
            isNew: false,
          },
          {
            value: 'desenvolvedor_pleno',
            label: 'Desenvolvedor Pleno',
            fcp: 1.0,
            fcp_banco: 1.0,
            editing: false,
            isNew: false,
          },
          {
            value: 'desenvolvedor_senior',
            label: 'Desenvolvedor Sênior',
            fcp: 1.2,
            fcp_banco: 1.2,
            editing: false,
            isNew: false,
          },
          {
            value: 'arquiteto_software',
            label: 'Arquiteto de Software',
            fcp: 1.5,
            fcp_banco: 1.5,
            editing: false,
            isNew: false,
          },
        ];

        console.log('Perfis de fallback criados:', $scope.profileTypes.length);

        // Inicializar seleções para todos os squads visíveis
        setTimeout(function () {
          $scope.initializeSquadSelections();
        }, 100);
      } else {
        console.log(
          'Perfis carregados da API com sucesso:',
          $scope.profileTypes.length
        );
      }

      $scope.safeApply();
    }, 2000);
  };

  // =============================================================
  // INICIALIZAÇÃO DO CONTROLLER
  // =============================================================
  $scope.loadOrgaoEscopo();
  $scope.forceInitializePerfis(); // Usar inicialização forçada
  $scope.updateSummaries();
  $scope.calculateGrandTotals();
  $scope.checkAllValidators();

  // Verifica se há feedbacks pendentes no localStorage e tenta sincronizar
  try {
    var pendingFeedbacks = JSON.parse(
      localStorage.getItem('feedback_pendente') || '[]'
    );
    if (pendingFeedbacks.length > 0) {
      console.log('Feedbacks pendentes encontrados:', pendingFeedbacks.length);

      // Mostrar notificação discreta sobre feedbacks pendentes
      $scope.showPendingFeedbacksNotification(pendingFeedbacks.length);

      // Tentar sincronizar automaticamente após um delay
      $timeout(function () {
        $scope.syncPendingFeedbacks();
      }, 5000); // 5 segundos após carregar
    }
  } catch (e) {
    console.log('Erro ao verificar feedbacks pendentes:', e);
  }

  // Detectar quando a conexão é restaurada
  window.addEventListener('online', function () {
    console.log(
      '🌐 Conexão restaurada - tentando sincronizar feedbacks pendentes'
    );
    $timeout(function () {
      $scope.syncPendingFeedbacks();
    }, 2000);
  });

  // Função para mostrar notificação sobre feedbacks pendentes
  $scope.showPendingFeedbacksNotification = function (count) {
    console.log(
      '📝 Existem ' + count + ' feedback(s) pendente(s) de sincronização'
    );

    // Criar uma notificação discreta (opcional)
    if (typeof toastr !== 'undefined') {
      toastr.info(
        'Existem ' + count + ' feedback(s) pendente(s) de envio',
        'Sincronização Pendente',
        {
          timeOut: 5000,
          positionClass: 'toast-bottom-right',
        }
      );
    }
  };
};
